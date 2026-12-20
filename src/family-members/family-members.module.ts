import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FamilyMember } from './entities/family-member.entity';
import { FamilyMembersService } from './family-members.service';
import { FamilyMembersController } from './family-members.controller';

@Module({
  imports: [TypeOrmModule.forFeature([FamilyMember])],
  providers: [FamilyMembersService],
  controllers: [FamilyMembersController],
})
export class FamilyMembersModule {}
