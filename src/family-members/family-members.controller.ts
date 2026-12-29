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
import { FamilyMembersService } from './family-members.service';
import { CreateFamilyMemberDto } from './dto/create-family-member.dto';
import { UpdateFamilyMemberDto } from './dto/update-family-member.dto';
import { FamilyMemberResponseDto } from './dto/family-member-response.dto';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { PermissionCode } from '../common/permissions/permission-catalog';
import { AuthenticatedUser } from '../users/users.service';

@ApiTags('family-members')
@Controller()
export class FamilyMembersController {
  constructor(private readonly familyMembersService: FamilyMembersService) {}

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('missionaries/:missionaryId/family')
  @ApiOkResponse({ type: [FamilyMemberResponseDto] })
  findAllForMissionary(@Param('missionaryId') missionaryId: string) {
    return this.familyMembersService.findAllForMissionary(missionaryId);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Post('family-members')
  @RequirePermissions(PermissionCode.FAMILY_MEMBERS_CREATE)
  @ApiCreatedResponse({ type: FamilyMemberResponseDto })
  create(
    @Req() request: Request & { user: AuthenticatedUser },
    @Body() dto: CreateFamilyMemberDto,
  ) {
    return this.familyMembersService.create(dto, request.user);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Patch('family-members/:id')
  @RequirePermissions(PermissionCode.FAMILY_MEMBERS_UPDATE)
  @ApiOkResponse({ type: FamilyMemberResponseDto })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateFamilyMemberDto,
    @Req() request: Request & { user: AuthenticatedUser },
  ) {
    return this.familyMembersService.update(id, dto, request.user);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Delete('family-members/:id')
  @RequirePermissions(PermissionCode.FAMILY_MEMBERS_DELETE)
  @ApiOkResponse({ description: 'Family member deleted' })
  remove(
    @Param('id') id: string,
    @Req() request: Request & { user: AuthenticatedUser },
  ) {
    return this.familyMembersService.remove(id, request.user);
  }
}
