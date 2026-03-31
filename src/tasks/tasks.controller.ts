import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { TasksService } from './tasks.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { GetUser } from '../common/decorators/get-user.decorator';
import { AssignTaskDto } from './dto/assign-task.dto';
import { CompleteTaskDto } from './dto/complete-task.dto';

@Controller('api/tasks')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post('assign')
  @Roles('admin')
  assignTask(@Body() dto: AssignTaskDto) {
    return this.tasksService.assignTask(dto);
  }

  @Get('my')
  @Roles('handler')
  getMyTasks(@GetUser() user: { id: string }) {
    return this.tasksService.getMyTasks(user.id);
  }

  @Patch(':id/start')
  @Roles('handler')
  startTask(@Param('id') id: string, @GetUser() user: { id: string }) {
    return this.tasksService.startTask(id, user.id);
  }

  @Patch(':id/complete')
  @Roles('handler')
  completeTask(
    @Param('id') id: string,
    @GetUser() user: { id: string },
    @Body() dto: CompleteTaskDto,
  ) {
    return this.tasksService.completeTask(id, user.id, dto);
  }

  @Delete('clear-reset')
  @Roles('admin')
  clearAllTasksAndResetReports() {
    return this.tasksService.clearAllTasksAndResetReports();
  }

  @Delete('clear-all')
  @Roles('admin')
  clearAllReportsAndTasks() {
    return this.tasksService.clearAllReportsAndTasks();
  }
}