import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MissionField } from './entities/mission-field.entity';
import { MissionaryPosting } from '../missionaries/entities/missionary-posting.entity';
import { MissionFieldsService } from './mission-fields.service';
import { MissionFieldsController } from './mission-fields.controller';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([MissionField, MissionaryPosting]),
    NotificationsModule,
  ],
  providers: [MissionFieldsService],
  controllers: [MissionFieldsController],
  exports: [MissionFieldsService],
})
export class MissionFieldsModule {}
