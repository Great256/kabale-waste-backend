import { IsOptional, IsString, IsUrl } from 'class-validator';

export class CompleteTaskDto {
  @IsOptional()
  @IsUrl({
    require_tld: false,
    require_protocol: true,
  })
  afterImageUrl?: string;

  @IsOptional()
  @IsString()
  completionNote?: string;
}