import {
  Body,
  Controller,
  Delete,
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
  ApiTags,
} from '@nestjs/swagger';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { PermissionCode } from '../common/permissions/permission-catalog';
import { CreateNewsletterSubscriptionDto } from './dto/create-newsletter-subscription.dto';
import { ListNewsletterSubscriptionsQueryDto } from './dto/list-newsletter-subscriptions-query.dto';
import { NewsletterSubscriptionListResponseDto } from './dto/newsletter-subscription-list-response.dto';
import { SubscribeResponseDto } from './dto/subscribe-response.dto';
import { UnsubscribeResponseDto } from './dto/unsubscribe-response.dto';
import { NewsletterSubscriptionsService } from './newsletter-subscriptions.service';

@ApiTags('newsletter-subscriptions')
@Controller('newsletter-subscriptions')
export class NewsletterSubscriptionsController {
  constructor(
    private readonly newsletterSubscriptionsService: NewsletterSubscriptionsService,
  ) {}

  @Post()
  @ApiCreatedResponse({ type: SubscribeResponseDto })
  subscribe(@Body() dto: CreateNewsletterSubscriptionDto) {
    return this.newsletterSubscriptionsService.subscribe(dto);
  }

  @Delete(':subscriptionId')
  @ApiOkResponse({ type: UnsubscribeResponseDto })
  unsubscribe(@Param('subscriptionId') subscriptionId: string) {
    return this.newsletterSubscriptionsService.unsubscribe(subscriptionId);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Get('mission-fields/:missionFieldId')
  @RequirePermissions(PermissionCode.NEWSLETTER_SUBSCRIPTIONS_READ)
  @ApiOkResponse({ type: NewsletterSubscriptionListResponseDto })
  findActiveForMissionField(
    @Param('missionFieldId') missionFieldId: string,
    @Query() query: ListNewsletterSubscriptionsQueryDto,
  ) {
    return this.newsletterSubscriptionsService.findActiveForMissionField(
      missionFieldId,
      query,
    );
  }
}
