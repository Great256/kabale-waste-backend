import { Injectable, NotFoundException } from '@nestjs/common';
import { NotificationType, ReportStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReportDto } from './dto/create-report.dto';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async createReport(userId: string, dto: CreateReportDto) {
    const report = await this.prisma.report.create({
      data: {
        description: dto.description,
        latitude: dto.latitude,
        longitude: dto.longitude,
        address: dto.address,
        beforeImageUrl: dto.beforeImageUrl,
        status: ReportStatus.pending,
        reportedById: userId,
      },
    });

    const admins = await this.prisma.user.findMany({
      where: { role: 'admin' },
      select: { id: true },
    });

    for (const admin of admins) {
      await this.notificationsService.createNotification({
        recipientId: admin.id,
        type: NotificationType.new_report,
        title: 'New Waste Report',
        message: 'A citizen has submitted a new waste report.',
        meta: { reportId: report.id },
      });
    }

    return {
      success: true,
      message: 'Waste report submitted successfully',
      data: report,
    };
  }

  async getMyReports(userId: string) {
    const reports = await this.prisma.report.findMany({
      where: {
        reportedById: userId,
      },
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        assignedTo: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
      },
    });

    return {
      success: true,
      message: 'Citizen reports fetched successfully',
      data: reports,
    };
  }

  async getAllReports() {
    const reports = await this.prisma.report.findMany({
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        reportedBy: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
          },
        },
        assignedTo: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
      },
    });

    return {
      success: true,
      message: 'All reports fetched successfully',
      data: reports,
    };
  }

  async getReportById(reportId: string) {
    const report = await this.prisma.report.findUnique({
      where: { id: reportId },
      include: {
        reportedBy: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
          },
        },
        assignedTo: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
      },
    });

    if (!report) {
      throw new NotFoundException('Report not found');
    }

    return {
      success: true,
      message: 'Report fetched successfully',
      data: report,
    };
  }
}