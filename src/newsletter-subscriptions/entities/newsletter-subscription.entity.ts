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

@Entity('newsletter_subscriptions')
@Index('UQ_newsletter_subscriptions_email_field', ['email', 'missionFieldId'], {
  unique: true,
})
@Index('IDX_newsletter_subscriptions_field_active', [
  'missionFieldId',
  'isActive',
])
export class NewsletterSubscription {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  email!: string;

  @ManyToOne(() => MissionField, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'missionFieldId' })
  missionField!: MissionField;

  @Exclude()
  @Column({ type: 'uuid' })
  missionFieldId!: string;

  @Column({ default: true })
  isActive!: boolean;

  @Column({ type: 'timestamp' })
  consentedAt!: Date;

  @Column({ type: 'timestamp', nullable: true })
  unsubscribedAt!: Date | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
