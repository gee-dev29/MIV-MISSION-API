import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Donation } from './entities/donation.entity';
import { PaymentEvent } from './entities/payment-event.entity';
import { DonationsService } from './donations.service';
import { DonationsController } from './donations.controller';
import { MissionFieldsModule } from '../mission-fields/mission-fields.module';
import { MissionFieldNeedsModule } from '../mission-field-needs/mission-field-needs.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { PaymentsModule } from '../payments/payments.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Donation, PaymentEvent]),
    MissionFieldsModule,
    MissionFieldNeedsModule,
    NotificationsModule,
    forwardRef(() => PaymentsModule),
  ],
  providers: [DonationsService],
  controllers: [DonationsController],
  exports: [DonationsService],
})
export class DonationsModule {}
