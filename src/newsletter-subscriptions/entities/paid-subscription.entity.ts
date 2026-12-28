import { Exclude } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { MissionField } from '../../mission-fields/entities/mission-field.entity';
import { MissionFieldNeed } from '../../mission-field-needs/entities/mission-field-need.entity';
import {
  SubscriptionStatus,
  PaymentProviderName,
} from '../../common/enums/donation-status.enum';

export enum SubscriptionBillingInterval {
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
  QUARTERLY = 'quarterly',
  YEARLY = 'yearly',
}

@Entity('paid_subscriptions')
@Index('IDX_paid_subscriptions_field_status', ['missionFieldId', 'status'])
export class PaidSubscription {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index({ unique: true })
  @Column()
  reference!: string;

  @Column()
  donorName!: string;

  @Column()
  donorEmail!: string;

  @Column({ type: 'enum', enum: PaymentProviderName })
  provider!: PaymentProviderName;

  @Exclude()
  @Index('IDX_paid_subscriptions_provider_subscription_id')
  @Column({ type: 'varchar', nullable: true })
  providerSubscriptionId!: string | null;

  @Exclude()
  @Column({ type: 'varchar', nullable: true })
  providerCustomerId!: string | null;

  /** Paystack email token required by the subscription disable endpoint. */
  @Exclude()
  @Column({ type: 'varchar', nullable: true })
  providerEmailToken!: string | null;

  @Column({ type: 'decimal', precision: 14, scale: 2 })
  amount!: number;

  @Column({ length: 3 })
  currency!: string;

  @Column({
    type: 'enum',
    enum: SubscriptionBillingInterval,
    default: SubscriptionBillingInterval.MONTHLY,
  })
  interval!: SubscriptionBillingInterval;

  @ManyToOne(() => MissionField, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'missionFieldId' })
  missionField!: MissionField;

  @Exclude()
  @Column()
  missionFieldId!: string;

  @ManyToOne(() => MissionFieldNeed, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'missionFieldNeedId' })
  missionFieldNeed!: MissionFieldNeed | null;

  @Exclude()
  @Column({ type: 'uuid', nullable: true })
  missionFieldNeedId!: string | null;

  @Column({
    type: 'enum',
    enum: SubscriptionStatus,
    default: SubscriptionStatus.PENDING,
  })
  status!: SubscriptionStatus;

  @Column({ type: 'timestamp', nullable: true })
  currentPeriodStart!: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  currentPeriodEnd!: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  cancelledAt!: Date | null;

  /**
   * Marks which upcoming renewal reminders have already been sent, so the
   * scheduler never notifies the same supporter twice for the same cycle.
   */
  @Column({ type: 'jsonb', default: () => "'{}'" })
  reminderSent!: Record<string, boolean>;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
