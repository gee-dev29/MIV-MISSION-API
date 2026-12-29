import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AuthService } from '../auth/auth.service';
import { AuthResponseDto } from '../auth/dto/auth-response.dto';
import { MissionarySignupDto } from '../auth/dto/missionary-signup.dto';
import { MissionariesService } from './missionaries.service';
import { UpdateMissionaryDto } from './dto/update-missionary.dto';
import { AssignMissionFieldDto } from './dto/assign-mission-field.dto';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { MissionaryListResponseDto } from './dto/missionary-list-response.dto';
import { MissionaryResponseDto } from './dto/missionary-response.dto';
import { MissionaryUpdateResponseDto } from './dto/missionary-update-response.dto';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { PermissionCode } from '../common/permissions/permission-catalog';
import { AuthenticatedUser } from '../users/users.service';

@ApiTags('missionaries')
@Controller('missionaries')
export class MissionariesController {
  constructor(
    private readonly missionariesService: MissionariesService,
    private readonly authService: AuthService,
  ) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get()
  @ApiOkResponse({ type: MissionaryListResponseDto })
  findAll(@Query() query: PaginationQueryDto) {
    return this.missionariesService.findAll(query);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('me')
  @ApiOkResponse({ type: MissionaryResponseDto })
  findMe(@Req() request: Request & { user: AuthenticatedUser }) {
    return this.missionariesService.findMe(request.user);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get(':id')
  @ApiOkResponse({ type: MissionaryResponseDto })
  findOne(@Param('id') id: string) {
    return this.missionariesService.findOne(id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Post()
  @RequirePermissions(PermissionCode.MISSIONARIES_CREATE)
  @ApiCreatedResponse({
    type: AuthResponseDto,
    description:
      'Missionary profile and user account created; login credentials are emailed to the missionary.',
  })
  signup(@Body() dto: MissionarySignupDto): Promise<AuthResponseDto> {
    return this.authService.registerMissionary(dto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Patch(':id')
  @RequirePermissions(PermissionCode.MISSIONARIES_UPDATE)
  @ApiOkResponse({ type: MissionaryUpdateResponseDto })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateMissionaryDto,
    @Req() request: Request & { user: AuthenticatedUser },
  ) {
    return this.missionariesService.update(id, dto, request.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Patch(':id/assign')
  @RequirePermissions(PermissionCode.MISSIONARIES_ASSIGN_FIELD)
  @ApiOkResponse({ type: MissionaryUpdateResponseDto })
  assignMissionField(
    @Param('id') id: string,
    @Body() dto: AssignMissionFieldDto,
    @Req() request: Request & { user: AuthenticatedUser },
  ) {
    return this.missionariesService.update(id, dto, request.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Delete(':id')
  @RequirePermissions(PermissionCode.MISSIONARIES_DELETE)
  @ApiOkResponse({ description: 'Missionary deleted' })
  remove(@Param('id') id: string) {
    return this.missionariesService.remove(id);
  }
}
