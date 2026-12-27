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
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { PermissionCode } from '../common/permissions/permission-catalog';
import { CreatePaidSubscriptionDto } from './dto/create-paid-subscription.dto';
import { ListPaidSubscriptionsQueryDto } from './dto/list-paid-subscriptions-query.dto';
import { PaidSubscriptionCancelResponseDto } from './dto/paid-subscription-cancel-response.dto';
import { PaidSubscriptionCheckoutResponseDto } from './dto/paid-subscription-checkout-response.dto';
import { PaidSubscriptionListResponseDto } from './dto/paid-subscription-list-response.dto';
import { PaidSubscriptionResponseDto } from './dto/paid-subscription-response.dto';
import { PaidSubscriptionsService } from './paid-subscriptions.service';

@ApiTags('paid-subscriptions')
@Controller('paid-subscriptions')
export class PaidSubscriptionsController {
  constructor(
    private readonly paidSubscriptionsService: PaidSubscriptionsService,
  ) {}

  @Post()
  @ApiOperation({
    summary: 'Start a recurring monthly (or other interval) paid subscription',
    description:
      'Creates a recurring subscription to support a mission field or one of its needs. The supporter is sent to Stripe or Paystack to authorize the mandate; the provider then charges the agreed amount automatically every interval and pays it into the destination account.',
  })
  @ApiCreatedResponse({ type: PaidSubscriptionCheckoutResponseDto })
  create(@Body() dto: CreatePaidSubscriptionDto) {
    return this.paidSubscriptionsService.create(dto);
  }

  @Get(':reference')
  @ApiOperation({ summary: 'Get a subscription by reference' })
  @ApiOkResponse({ type: PaidSubscriptionResponseDto })
  findByReference(@Param('reference') reference: string) {
    return this.paidSubscriptionsService.findByReference(reference);
  }

  @Post(':reference/cancel')
  @ApiOperation({ summary: 'Cancel a recurring subscription' })
  @ApiOkResponse({ type: PaidSubscriptionCancelResponseDto })
  cancel(@Param('reference') reference: string) {
    return this.paidSubscriptionsService.cancel(reference);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Get()
  @ApiOperation({ summary: 'List paid subscriptions' })
  @RequirePermissions(PermissionCode.PAID_SUBSCRIPTIONS_READ)
  @ApiOkResponse({ type: PaidSubscriptionListResponseDto })
  findAllAdmin(@Query() query: ListPaidSubscriptionsQueryDto) {
    return this.paidSubscriptionsService.findAllAdmin(query);
  }
}
