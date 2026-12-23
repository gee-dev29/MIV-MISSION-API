import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Missionary } from './entities/missionary.entity';
import { MissionaryPosting } from './entities/missionary-posting.entity';
import { MissionariesService } from './missionaries.service';
import { MissionariesController } from './missionaries.controller';
import { AuthModule } from '../auth/auth.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Missionary, MissionaryPosting]),
    AuthModule,
    NotificationsModule,
  ],
  providers: [MissionariesService],
  controllers: [MissionariesController],
  exports: [MissionariesService],
})
export class MissionariesModule {}
