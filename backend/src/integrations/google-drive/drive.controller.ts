import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { DriveService } from './drive.service';
import { JwtAuthGuard } from '../../modules/auth/guards/auth.guards';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { ROLES } from '../../common/constants/roles';

class ValidateFolderDto {
  @ApiProperty({ description: 'ID o URL de la carpeta de Google Drive' })
  @IsString()
  folderId: string;
}

@ApiTags('integrations/drive')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('integrations/drive')
export class DriveController {
  constructor(private readonly drive: DriveService) {}

  @Get('status')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN, ROLES.TEACHER)
  @ApiOperation({ summary: 'Estado de la integración con Google Drive' })
  status() {
    return this.drive.getStatus().catch(() => ({
      data: { configured: false, serviceAccountEmail: null },
    }));
  }

  @Post('folders/validate')
  @Roles(ROLES.SUPERADMIN, ROLES.ADMIN, ROLES.TEACHER)
  @ApiOperation({ summary: 'Validar acceso a una carpeta de Drive' })
  async validateFolder(@Body() dto: ValidateFolderDto) {
    const folder = await this.drive.validateFolder(dto.folderId);
    return { data: folder };
  }
}
