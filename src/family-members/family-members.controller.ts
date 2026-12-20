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
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { FamilyMembersService } from './family-members.service';
import { CreateFamilyMemberDto } from './dto/create-family-member.dto';
import { UpdateFamilyMemberDto } from './dto/update-family-member.dto';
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
  findAllForMissionary(@Param('missionaryId') missionaryId: string) {
    return this.familyMembersService.findAllForMissionary(missionaryId);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Post('family-members')
  @RequirePermissions(PermissionCode.FAMILY_MEMBERS_CREATE)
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
  update(@Param('id') id: string, @Body() dto: UpdateFamilyMemberDto) {
    return this.familyMembersService.update(id, dto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Delete('family-members/:id')
  @RequirePermissions(PermissionCode.FAMILY_MEMBERS_DELETE)
  remove(@Param('id') id: string) {
    return this.familyMembersService.remove(id);
  }
}
