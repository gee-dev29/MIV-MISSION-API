import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { VerificationStatus } from '../../common/enums/verification-status.enum';
import { MissionFieldNeed } from '../../mission-field-needs/entities/mission-field-need.entity';
import { Missionary } from '../../missionaries/entities/missionary.entity';
import { MissionaryPosting } from '../../missionaries/entities/missionary-posting.entity';
import { Donation } from '../../donations/entities/donation.entity';

export enum MissionFieldStatus {
  PLANNED = 'planned',
  PLANTED = 'planted',
  ACTIVE = 'active',
}

@Entity('mission_fields')
export class MissionField {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  name!: string;

  @Column()
  country!: string;

  @Column({ nullable: true })
  region!: string;

  @Column({ nullable: true })
  city!: string;

  @Column({ type: 'int', nullable: true })
  population!: number;

  @Column({ nullable: true })
  denomination!: string;

  @Column({ type: 'date', nullable: true })
  foundedAt!: Date;

  @Column({
    type: 'enum',
    enum: MissionFieldStatus,
    default: MissionFieldStatus.ACTIVE,
  })
  status!: MissionFieldStatus;

  @Column({ type: 'text', nullable: true })
  description!: string;

  @Column('simple-array', { nullable: true })
  photoUrls!: string[];

  @Column({
    type: 'enum',
    enum: VerificationStatus,
    default: VerificationStatus.PENDING,
  })
  verificationStatus!: VerificationStatus;

  @Column({ type: 'text', nullable: true })
  verificationNote!: string | null;

  @Column({ nullable: true })
  contactEmail!: string;

  @OneToMany(() => MissionFieldNeed, (need) => need.missionField, {
    cascade: true,
  })
  needs!: MissionFieldNeed[];

  @OneToMany(() => Missionary, 'missionField')
  missionaries!: Missionary[];

  @OneToMany(() => MissionaryPosting, 'missionField')
  missionaryPostings!: MissionaryPosting[];

  @OneToMany(() => Donation, 'missionField')
  donations!: Donation[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
