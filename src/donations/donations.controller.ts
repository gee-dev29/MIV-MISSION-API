import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { DonationsService } from './donations.service';
import { CreateDonationDto } from './dto/create-donation.dto';
import { ListDonationsQueryDto } from './dto/list-donations-query.dto';
import { DonationCheckoutResponseDto } from './dto/donation-checkout-response.dto';
import { DonationListResponseDto } from './dto/donation-list-response.dto';
import { DonationResponseDto } from './dto/donation-response.dto';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { PermissionCode } from '../common/permissions/permission-catalog';

@ApiTags('donations')
@Controller('donations')
export class DonationsController {
  constructor(private readonly donationsService: DonationsService) {}

  @Post()
  @ApiOperation({
    summary: 'Create a donation and start checkout with Stripe or Paystack',
  })
  @ApiCreatedResponse({
    type: DonationCheckoutResponseDto,
    description: 'Returns the donation reference and provider checkout URL',
  })
  create(@Body() dto: CreateDonationDto) {
    return this.donationsService.create(dto);
  }

  @Get(':reference')
  @ApiOkResponse({ type: DonationResponseDto })
  findByReference(@Param('reference') reference: string) {
    return this.donationsService.findByReference(reference);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Get()
  @RequirePermissions(PermissionCode.DONATIONS_READ)
  @ApiOkResponse({ type: DonationListResponseDto })
  findAllAdmin(@Query() query: ListDonationsQueryDto) {
    return this.donationsService.findAllAdmin(query);
  }
}
