import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Donation } from '../donations/entities/donation.entity';
import { MissionField } from '../mission-fields/entities/mission-field.entity';
import { MissionFieldNeed } from '../mission-field-needs/entities/mission-field-need.entity';
import { PaidSubscription } from '../newsletter-subscriptions/entities/paid-subscription.entity';
import { ReportsService } from './reports.service';
import { ReportsController } from './reports.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Donation,
      MissionField,
      MissionFieldNeed,
      PaidSubscription,
    ]),
  ],
  providers: [ReportsService],
  controllers: [ReportsController],
})
export class ReportsModule {}
