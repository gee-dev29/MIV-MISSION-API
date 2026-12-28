import { Exclude } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { MissionField } from '../../mission-fields/entities/mission-field.entity';
import { MissionFieldNeed } from '../../mission-field-needs/entities/mission-field-need.entity';
import {
  DonationStatus,
  PaymentProviderName,
} from '../../common/enums/donation-status.enum';
import { PaymentEvent } from './payment-event.entity';

@Entity('donations')
export class Donation {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index({ unique: true })
  @Column()
  reference!: string;

  @Column()
  donorName!: string;

  @Column()
  donorEmail!: string;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  amount!: number;

  @Column({ length: 3 })
  currency!: string;

  @ManyToOne(() => MissionField, (missionField) => missionField.donations, {
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'missionFieldId' })
  missionField!: MissionField;

  @Exclude()
  @Column()
  missionFieldId!: string;

  @ManyToOne(() => MissionFieldNeed, (need) => need.donations, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'missionFieldNeedId' })
  missionFieldNeed!: MissionFieldNeed | null;

  @Exclude()
  @Column({ type: 'uuid', nullable: true })
  missionFieldNeedId!: string | null;

  @Column({ type: 'enum', enum: PaymentProviderName })
  provider!: PaymentProviderName;

  @Column({ nullable: true })
  providerReference!: string;

  @Column({
    type: 'enum',
    enum: DonationStatus,
    default: DonationStatus.PENDING,
  })
  status!: DonationStatus;

  @OneToMany(() => PaymentEvent, (event) => event.donation)
  events!: PaymentEvent[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
