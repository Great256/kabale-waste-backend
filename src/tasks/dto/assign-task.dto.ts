import { IsString } from 'class-validator';

export class AssignTaskDto {
  @IsString()
  reportId: string;

  @IsString()
  handlerId: string;
}