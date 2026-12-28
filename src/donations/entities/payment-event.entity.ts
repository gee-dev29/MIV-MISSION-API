import { Exclude } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Donation } from './donation.entity';
import { PaymentProviderName } from '../../common/enums/donation-status.enum';

@Entity('payment_events')
export class PaymentEvent {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Donation, (donation) => donation.events, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'donationId' })
  donation!: Donation;

  @Exclude()
  @Column()
  donationId!: string;

  @Column({ type: 'enum', enum: PaymentProviderName })
  provider!: PaymentProviderName;

  @Column()
  eventType!: string;

  /**
   * Normalized amount in major currency units (same scale as donations.amount),
   * parsed from the provider payload. Null for events that carry no amount
   * (e.g. checkout.session.expired) or providers/events without one.
   */
  @Column({ type: 'numeric', precision: 14, scale: 2, nullable: true })
  amount!: number | null;

  @Column({ type: 'jsonb' })
  rawPayload!: Record<string, any>;

  @CreateDateColumn()
  createdAt!: Date;
}
