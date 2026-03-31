import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationType, ReportStatus, TaskStatus, UserRole } from '@prisma/client';
import { AssignTaskDto } from './dto/assign-task.dto';
import { CompleteTaskDto } from './dto/complete-task.dto';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async assignTask(dto: AssignTaskDto) {
    const report = await this.prisma.report.findUnique({
      where: { id: dto.reportId },
    });

    if (!report) {
      throw new NotFoundException('Report not found');
    }

    const handler = await this.prisma.user.findUnique({
      where: { id: dto.handlerId },
    });

    if (!handler) {
      throw new NotFoundException('Handler not found');
    }

    if (handler.role !== UserRole.handler) {
      throw new BadRequestException('Selected user is not a handler');
    }

    const existingTask = await this.prisma.task.findUnique({
      where: { reportId: dto.reportId },
    });

    if (existingTask) {
      throw new BadRequestException('This report is already assigned');
    }

    const task = await this.prisma.task.create({
      data: {
        reportId: dto.reportId,
        handlerId: dto.handlerId,
        status: TaskStatus.assigned,
      },
      include: {
        report: true,
        handler: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
      },
    });

    await this.prisma.report.update({
      where: { id: dto.reportId },
      data: {
        status: ReportStatus.assigned,
        assignedToId: dto.handlerId,
      },
    });

    await this.notificationsService.createNotification({
      recipientId: dto.handlerId,
      type: NotificationType.task_assigned,
      title: 'New Task Assigned',
      message: 'You have been assigned a new waste handling task.',
      meta: { taskId: task.id, reportId: dto.reportId },
    });

    await this.notificationsService.createNotification({
      recipientId: report.reportedById,
      type: NotificationType.report_assigned,
      title: 'Report Assigned',
      message: 'Your waste report has been assigned to a handler.',
      meta: { reportId: dto.reportId },
    });

    return {
      success: true,
      message: 'Task assigned successfully',
      data: task,
    };
  }

  async getMyTasks(userId: string) {
    const tasks = await this.prisma.task.findMany({
      where: {
        handlerId: userId,
      },
      orderBy: {
        assignedAt: 'desc',
      },
      include: {
        report: {
          include: {
            reportedBy: {
              select: {
                id: true,
                fullName: true,
                email: true,
                phone: true,
              },
            },
          },
        },
      },
    });

    return {
      success: true,
      message: 'Assigned tasks fetched successfully',
      data: tasks,
    };
  }

  async startTask(taskId: string, userId: string) {
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    if (task.handlerId !== userId) {
      throw new ForbiddenException('You are not assigned to this task');
    }

    const updatedTask = await this.prisma.task.update({
      where: { id: taskId },
      data: {
        status: TaskStatus.in_progress,
        startedAt: new Date(),
      },
      include: {
        report: true,
      },
    });

    await this.prisma.report.update({
      where: { id: task.reportId },
      data: {
        status: ReportStatus.in_progress,
      },
    });

    const admins = await this.prisma.user.findMany({
      where: { role: 'admin' },
      select: { id: true },
    });

    for (const admin of admins) {
      await this.notificationsService.createNotification({
        recipientId: admin.id,
        type: NotificationType.task_started,
        title: 'Task Started',
        message: 'A handler has started working on an assigned task.',
        meta: { taskId, reportId: task.reportId },
      });
    }

    return {
      success: true,
      message: 'Task started successfully',
      data: updatedTask,
    };
  }

  async completeTask(taskId: string, userId: string, dto: CompleteTaskDto) {
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
      include: { report: true },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    if (task.handlerId !== userId) {
      throw new ForbiddenException('You are not assigned to this task');
    }

    const updatedTask = await this.prisma.task.update({
      where: { id: taskId },
      data: {
        status: TaskStatus.completed,
        completedAt: new Date(),
      },
      include: {
        report: true,
      },
    });

    await this.prisma.report.update({
      where: { id: task.reportId },
      data: {
        status: ReportStatus.completed,
        afterImageUrl: dto.afterImageUrl,
        completionNote: dto.completionNote,
      },
    });

    const admins = await this.prisma.user.findMany({
      where: { role: 'admin' },
      select: { id: true },
    });

    for (const admin of admins) {
      await this.notificationsService.createNotification({
        recipientId: admin.id,
        type: NotificationType.task_completed,
        title: 'Task Completed',
        message: 'A handler has completed a waste cleanup task.',
        meta: { taskId, reportId: task.reportId },
      });
    }

    await this.notificationsService.createNotification({
      recipientId: task.report.reportedById,
      type: NotificationType.report_completed,
      title: 'Report Completed',
      message: 'Your reported waste issue has been handled successfully.',
      meta: { reportId: task.reportId },
    });

    return {
      success: true,
      message: 'Task completed successfully',
      data: updatedTask,
    };
  }

  async clearAllTasksAndResetReports() {
    await this.prisma.task.deleteMany({});

    await this.prisma.report.updateMany({
      data: {
        status: ReportStatus.pending,
        assignedToId: null,
        afterImageUrl: null,
        completionNote: null,
      },
    });

    await this.prisma.notification.deleteMany({});

    return {
      success: true,
      message: 'All tasks cleared and reports reset successfully',
    };
  }

  async clearAllReportsAndTasks() {
    await this.prisma.task.deleteMany({});
    await this.prisma.report.deleteMany({});
    await this.prisma.notification.deleteMany({});

    return {
      success: true,
      message: 'All reports and tasks cleared successfully',
    };
  }
}