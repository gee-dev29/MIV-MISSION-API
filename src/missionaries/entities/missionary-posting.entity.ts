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
import { Missionary } from './missionary.entity';

@Entity('missionary_postings')
@Index('IDX_missionary_postings_active_missionary', ['missionaryId'], {
  unique: true,
  where: '"missionaryId" IS NOT NULL AND "endedAt" IS NULL',
})
@Index('IDX_missionary_postings_field_dates', ['missionFieldId', 'startedAt'])
export class MissionaryPosting {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Missionary, 'postings', {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'missionaryId' })
  missionary!: Missionary | null;

  @Exclude()
  @Column({ type: 'uuid', nullable: true })
  missionaryId!: string | null;

  @Column()
  missionaryName!: string;

  @ManyToOne(() => MissionField, 'missionaryPostings', {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'missionFieldId' })
  missionField!: MissionField;

  @Exclude()
  @Column({ type: 'uuid' })
  missionFieldId!: string;

  @Column({ type: 'date', nullable: true })
  startedAt!: Date | null;

  @Column({ type: 'date', nullable: true })
  endedAt!: Date | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
