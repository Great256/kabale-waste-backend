import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationType } from '@prisma/client';
import * as webPush from 'web-push';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {
    const publicKey = process.env.VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    const subject = process.env.VAPID_SUBJECT;

    if (publicKey && privateKey && subject) {
      webPush.setVapidDetails(subject, publicKey, privateKey);
    }
  }

  async createNotification(params: {
    recipientId: string;
    type?: NotificationType;
    title: string;
    message: string;
    meta?: Record<string, any>;
  }) {
    const notification = await this.prisma.notification.create({
      data: {
        recipientId: params.recipientId,
        type: params.type || NotificationType.general,
        title: params.title,
        message: params.message,
        meta: params.meta ? JSON.stringify(params.meta) : null,
      },
    });

    await this.sendPushToUser(params.recipientId, {
      title: params.title,
      body: params.message,
      meta: params.meta || {},
    });

    return notification;
  }

  async getMyNotifications(userId: string) {
    const notifications = await this.prisma.notification.findMany({
      where: { recipientId: userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return {
      success: true,
      message: 'Notifications fetched successfully',
      data: notifications,
    };
  }

  async markAsRead(notificationId: string, userId: string) {
    const notification = await this.prisma.notification.updateMany({
      where: {
        id: notificationId,
        recipientId: userId,
      },
      data: {
        isRead: true,
      },
    });

    return {
      success: true,
      message: 'Notification marked as read',
      data: notification,
    };
  }

  async markAllAsRead(userId: string) {
    await this.prisma.notification.updateMany({
      where: {
        recipientId: userId,
        isRead: false,
      },
      data: {
        isRead: true,
      },
    });

    return {
      success: true,
      message: 'All notifications marked as read',
    };
  }

  async saveSubscription(userId: string, dto: { endpoint: string; p256dh: string; auth: string }) {
    const subscription = await this.prisma.pushSubscription.upsert({
      where: { endpoint: dto.endpoint },
      update: {
        userId,
        p256dh: dto.p256dh,
        auth: dto.auth,
      },
      create: {
        userId,
        endpoint: dto.endpoint,
        p256dh: dto.p256dh,
        auth: dto.auth,
      },
    });

    return {
      success: true,
      message: 'Push subscription saved successfully',
      data: subscription,
    };
  }

  async sendPushToUser(userId: string, payload: { title: string; body: string; meta?: Record<string, any> }) {
    const subscriptions = await this.prisma.pushSubscription.findMany({
      where: { userId },
    });

    for (const sub of subscriptions) {
      try {
        await webPush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: {
              p256dh: sub.p256dh,
              auth: sub.auth,
            },
          },
          JSON.stringify(payload),
        );
      } catch (error: any) {
        if (error?.statusCode === 404 || error?.statusCode === 410) {
          await this.prisma.pushSubscription.delete({
            where: { endpoint: sub.endpoint },
          });
        }
      }
    }
  }
}