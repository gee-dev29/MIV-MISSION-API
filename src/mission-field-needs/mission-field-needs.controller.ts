import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Request } from 'express';
import { MissionFieldNeedsService } from './mission-field-needs.service';
import { CreateMissionFieldNeedDto } from './dto/create-mission-field-need.dto';
import { CreateNeedBatchDto } from './dto/create-need-batch.dto';
import { CreateNeedBatchResponseDto } from './dto/create-need-batch-response.dto';
import { UpdateMissionFieldNeedDto } from './dto/update-mission-field-need.dto';
import { MissionFieldNeedResponseDto } from './dto/mission-field-need-response.dto';
import { VerifyDto } from '../common/dto/verify.dto';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../common/guards/optional-jwt-auth.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { PermissionCode } from '../common/permissions/permission-catalog';
import { AuthenticatedUser } from '../users/users.service';

@ApiTags('mission-field-needs')
@Controller()
export class MissionFieldNeedsController {
  constructor(
    private readonly missionFieldNeedsService: MissionFieldNeedsService,
  ) {}

  @UseGuards(OptionalJwtAuthGuard)
  @Get('mission-fields/:missionFieldId/needs')
  @ApiOkResponse({ type: [MissionFieldNeedResponseDto] })
  findAllForMissionFieldPublic(
    @Param('missionFieldId') missionFieldId: string,
    @Req() request: Request & { user?: AuthenticatedUser },
  ) {
    return this.missionFieldNeedsService.findAllForMissionFieldPublic(
      missionFieldId,
      request.user,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Get('mission-fields/:missionFieldId/needs/admin')
  @RequirePermissions(PermissionCode.MISSION_FIELD_NEEDS_READ_ADMIN)
  @ApiOkResponse({ type: [MissionFieldNeedResponseDto] })
  findAllForMissionFieldAdmin(@Param('missionFieldId') missionFieldId: string) {
    return this.missionFieldNeedsService.findAllForMissionFieldAdmin(
      missionFieldId,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('mission-field-needs/:id')
  @ApiOkResponse({ type: MissionFieldNeedResponseDto })
  findOnePublic(@Param('id') id: string) {
    return this.missionFieldNeedsService.findOnePublic(id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Post('mission-field-needs')
  @RequirePermissions(PermissionCode.MISSION_FIELD_NEEDS_CREATE)
  @ApiCreatedResponse({ type: MissionFieldNeedResponseDto })
  create(
    @Req() request: Request & { user: AuthenticatedUser },
    @Body() dto: CreateMissionFieldNeedDto,
  ) {
    return this.missionFieldNeedsService.create(dto, request.user);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Post('mission-field-needs/batch')
  @RequirePermissions(PermissionCode.MISSION_FIELD_NEEDS_CREATE)
  @ApiCreatedResponse({ type: CreateNeedBatchResponseDto })
  createBatch(
    @Req() request: Request & { user: AuthenticatedUser },
    @Body() dto: CreateNeedBatchDto,
  ) {
    return this.missionFieldNeedsService.createBatch(dto, request.user);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Patch('mission-field-needs/:id')
  @RequirePermissions(PermissionCode.MISSION_FIELD_NEEDS_UPDATE)
  @ApiOkResponse({ type: MissionFieldNeedResponseDto })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateMissionFieldNeedDto,
    @Req() request: Request & { user: AuthenticatedUser },
  ) {
    return this.missionFieldNeedsService.update(id, dto, request.user);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Patch('mission-field-needs/:id/verify')
  @RequirePermissions(PermissionCode.MISSION_FIELD_NEEDS_VERIFY)
  @ApiOkResponse({ type: MissionFieldNeedResponseDto })
  verify(@Param('id') id: string, @Body() dto: VerifyDto) {
    return this.missionFieldNeedsService.verify(id, dto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Delete('mission-field-needs/:id')
  @RequirePermissions(PermissionCode.MISSION_FIELD_NEEDS_DELETE)
  @ApiOkResponse({ description: 'Mission field need deleted' })
  remove(@Param('id') id: string) {
    return this.missionFieldNeedsService.remove(id);
  }
}
