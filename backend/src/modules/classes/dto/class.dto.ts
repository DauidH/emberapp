import { IsString, IsOptional, IsInt, IsArray, MinLength, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateClassDto {
  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({ description: 'Categoría de guías asociada a la clase' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  guideCategoryId?: number;
  @ApiPropertyOptional({ description: 'Solo admin: ID del docente dueño' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  teacherId?: number;
}

export class UpdateClassDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  guideCategoryId?: number;
}

export class AssignStudentsDto {
  @ApiProperty({ type: [Number] })
  @IsArray()
  @Type(() => Number)
  @IsInt({ each: true })
  studentIds: number[];
}
