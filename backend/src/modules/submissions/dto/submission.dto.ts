import { IsNumber, IsOptional, IsString, Min, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class GradeSubmissionDto {
  @ApiProperty()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  score: number;

  @ApiPropertyOptional({ default: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxScore?: number;
}

export class CommentSubmissionDto {
  @ApiProperty()
  @IsString()
  @MaxLength(5000)
  body: string;
}
