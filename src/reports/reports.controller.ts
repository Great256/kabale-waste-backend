import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { GetUser } from '../common/decorators/get-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { CreateReportDto } from './dto/create-report.dto';

@Controller('api/reports')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Post()
  @Roles('citizen')
  createReport(@GetUser() user: { id: string }, @Body() dto: CreateReportDto) {
    return this.reportsService.createReport(user.id, dto);
  }

  @Get('my')
  @Roles('citizen')
  getMyReports(@GetUser() user: { id: string }) {
    return this.reportsService.getMyReports(user.id);
  }

  @Get()
  @Roles('admin')
  getAllReports() {
    return this.reportsService.getAllReports();
  }

  @Get(':id')
  getReportById(@Param('id') id: string) {
    return this.reportsService.getReportById(id);
  }
}