import { Body, Controller, Param, Post, Req, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { Request } from 'express';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { PermissionCode } from '../common/permissions/permission-catalog';
import { AuthenticatedUser } from '../users/users.service';
import { CreateMissionFieldNewsletterDto } from './dto/create-mission-field-newsletter.dto';
import { MissionFieldNewsletterResponseDto } from './dto/mission-field-newsletter-response.dto';
import { MissionFieldNewslettersService } from './mission-field-newsletters.service';

@ApiTags('mission-field-newsletters')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('missionaries/:missionaryId/newsletters')
export class MissionFieldNewslettersController {
  constructor(
    private readonly missionFieldNewslettersService: MissionFieldNewslettersService,
  ) {}

  @Post()
  @RequirePermissions(PermissionCode.MISSION_FIELD_NEWSLETTERS_CREATE)
  @ApiOperation({
    summary: 'Create a newsletter for a missionary’s assigned mission field',
  })
  @ApiParam({
    name: 'missionaryId',
    description: 'Missionary profile UUID; the missionary must be assigned',
    format: 'uuid',
  })
  @ApiCreatedResponse({
    type: MissionFieldNewsletterResponseDto,
    description:
      'Newsletter created and sent to active subscribers of the missionary’s assigned field',
  })
  create(
    @Param('missionaryId') missionaryId: string,
    @Body() dto: CreateMissionFieldNewsletterDto,
    @Req() request: Request & { user: AuthenticatedUser },
  ) {
    return this.missionFieldNewslettersService.create(
      missionaryId,
      dto,
      request.user,
    );
  }
}
