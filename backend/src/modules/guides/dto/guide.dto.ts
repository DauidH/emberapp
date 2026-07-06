import { IsInt, IsOptional, IsString, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class SyncGuidesDto {
  @ApiProperty()
  @Type(() => Number)
  @IsInt()
  categoryId: number;
}

export class UpdateGuideDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  sortOrder?: number;
}

export class UpdateGuideCategoryDriveDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  driveFolderId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  driveSubmissionsFolderId?: string;
}
