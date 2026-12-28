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
import { Missionary } from '../../missionaries/entities/missionary.entity';
import { User } from '../../users/entities/user.entity';

@Entity('mission_field_newsletters')
@Index('IDX_mission_field_newsletters_field_created', [
  'missionFieldId',
  'createdAt',
])
export class MissionFieldNewsletter {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => MissionField, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'missionFieldId' })
  missionField!: MissionField;

  @Exclude()
  @Column({ type: 'uuid' })
  missionFieldId!: string;

  @ManyToOne(() => Missionary, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'missionaryId' })
  missionary!: Missionary | null;

  @Exclude()
  @Column({ type: 'uuid', nullable: true })
  missionaryId!: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'createdByUserId' })
  createdBy!: User | null;

  @Exclude()
  @Column({ type: 'uuid', nullable: true })
  createdByUserId!: string | null;

  @Column({ type: 'varchar', length: 200 })
  title!: string;

  @Column({ type: 'text' })
  content!: string;

  @Column({ type: 'varchar', length: 2048, nullable: true })
  coverImageUrl!: string | null;

  @Column({ type: 'int', default: 0 })
  recipientCount!: number;

  @Column({ type: 'int', default: 0 })
  sentCount!: number;

  @Column({ type: 'int', default: 0 })
  failedCount!: number;

  @Column({ type: 'timestamp', nullable: true })
  sentAt!: Date | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
