import { Exclude } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { VerificationStatus } from '../../common/enums/verification-status.enum';
import { MissionField } from '../../mission-fields/entities/mission-field.entity';
import { Donation } from '../../donations/entities/donation.entity';

export enum MissionFieldNeedType {
  BUILDING = 'building',
  WATER = 'water',
  MEDICAL = 'medical',
  EDUCATION = 'education',
  FOOD = 'food',
  TRANSPORT = 'transport',
  EQUIPMENT = 'equipment',
  OTHER = 'other',
}

export enum MissionFieldNeedStatus {
  OPEN = 'open',
  FULFILLED = 'fulfilled',
}

@Entity('mission_field_needs')
export class MissionFieldNeed {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => MissionField, (missionField) => missionField.needs, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'missionFieldId' })
  missionField!: MissionField;

  @Exclude()
  @Column()
  missionFieldId!: string;

  @Column({ type: 'enum', enum: MissionFieldNeedType })
  type!: MissionFieldNeedType;

  @Column({ type: 'text' })
  description!: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  targetAmount!: number;

  @Column({ type: 'decimal', precision: 14, scale: 2, nullable: true })
  cost!: number | null;

  @Column({ type: 'decimal', precision: 14, scale: 2, default: 0 })
  amountRaised!: number;

  @Column({ default: 3 })
  priority!: number;

  @Column({ type: 'jsonb', nullable: true })
  attachmentUrls!: string[] | null;

  @Column({
    type: 'enum',
    enum: MissionFieldNeedStatus,
    default: MissionFieldNeedStatus.OPEN,
  })
  status!: MissionFieldNeedStatus;

  @Column({
    type: 'enum',
    enum: VerificationStatus,
    default: VerificationStatus.PENDING,
  })
  verificationStatus!: VerificationStatus;

  @Column({ type: 'text', nullable: true })
  verificationNote!: string | null;

  @OneToMany(() => Donation, (donation) => donation.missionFieldNeed)
  donations!: Donation[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
