import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MissionFieldNeed } from './entities/mission-field-need.entity';
import { MissionaryPosting } from '../missionaries/entities/missionary-posting.entity';
import { MissionFieldNeedsService } from './mission-field-needs.service';
import { MissionFieldNeedsController } from './mission-field-needs.controller';

@Module({
  imports: [TypeOrmModule.forFeature([MissionFieldNeed, MissionaryPosting])],
  providers: [MissionFieldNeedsService],
  controllers: [MissionFieldNeedsController],
  exports: [MissionFieldNeedsService],
})
export class MissionFieldNeedsModule {}
