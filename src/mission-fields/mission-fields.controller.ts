import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { MissionFieldsService } from './mission-fields.service';
import { CreateMissionFieldDto } from './dto/create-mission-field.dto';
import { UpdateMissionFieldDto } from './dto/update-mission-field.dto';
import { ListMissionFieldsQueryDto } from './dto/list-mission-fields-query.dto';
import { VerifyDto } from '../common/dto/verify.dto';
import { MissionFieldListResponseDto } from './dto/mission-field-list-response.dto';
import { MissionFieldResponseDto } from './dto/mission-field-response.dto';
import { MissionaryHistoryItemDto } from './dto/missionary-history-item.dto';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { PermissionCode } from '../common/permissions/permission-catalog';

@ApiTags('mission-fields')
@Controller('mission-fields')
export class MissionFieldsController {
  constructor(private readonly missionFieldsService: MissionFieldsService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get()
  @ApiOkResponse({ type: MissionFieldListResponseDto })
  findAllPublic(@Query() query: ListMissionFieldsQueryDto) {
    return this.missionFieldsService.findAllPublic(query);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get(':id')
  @ApiOkResponse({ type: MissionFieldResponseDto })
  findOnePublic(@Param('id') id: string) {
    return this.missionFieldsService.findOnePublic(id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get(':id/missionary-history')
  @ApiOkResponse({ type: [MissionaryHistoryItemDto] })
  findMissionaryHistory(@Param('id') id: string) {
    return this.missionFieldsService.findMissionaryHistory(id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Get('admin/all')
  @RequirePermissions(PermissionCode.MISSION_FIELDS_LIST_ADMIN)
  @ApiOkResponse({ type: MissionFieldListResponseDto })
  findAllAdmin(@Query() query: ListMissionFieldsQueryDto) {
    return this.missionFieldsService.findAllAdmin(query);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Get('admin/:id')
  @RequirePermissions(PermissionCode.MISSION_FIELDS_VIEW_ADMIN)
  @ApiOkResponse({ type: MissionFieldResponseDto })
  findOneAdmin(@Param('id') id: string) {
    return this.missionFieldsService.findOneAdmin(id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Post()
  @RequirePermissions(PermissionCode.MISSION_FIELDS_CREATE)
  @ApiCreatedResponse({ type: MissionFieldResponseDto })
  create(@Body() dto: CreateMissionFieldDto) {
    return this.missionFieldsService.create(dto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Patch(':id')
  @RequirePermissions(PermissionCode.MISSION_FIELDS_UPDATE)
  @ApiOkResponse({ type: MissionFieldResponseDto })
  update(@Param('id') id: string, @Body() dto: UpdateMissionFieldDto) {
    return this.missionFieldsService.update(id, dto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Patch(':id/verify')
  @RequirePermissions(PermissionCode.MISSION_FIELDS_VERIFY)
  @ApiOkResponse({ type: MissionFieldResponseDto })
  verify(@Param('id') id: string, @Body() dto: VerifyDto) {
    return this.missionFieldsService.verify(id, dto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Delete(':id')
  @RequirePermissions(PermissionCode.MISSION_FIELDS_DELETE)
  @ApiOkResponse({ description: 'Mission field deleted' })
  remove(@Param('id') id: string) {
    return this.missionFieldsService.remove(id);
  }
}
