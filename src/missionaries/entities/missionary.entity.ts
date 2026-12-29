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
import { MissionField } from '../../mission-fields/entities/mission-field.entity';
import { FamilyMember } from '../../family-members/entities/family-member.entity';
import { MissionaryPosting } from './missionary-posting.entity';

export enum MissionaryStatus {
  ACTIVE = 'active',
  FURLOUGH = 'furlough',
  RETIRED = 'retired',
}

@Entity('missionaries')
export class Missionary {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  fullName!: string;

  @Column({ type: 'text', nullable: true })
  bio!: string;

  @Column({ type: 'varchar', length: 2048, nullable: true })
  photoUrl!: string | null;

  @Column({ nullable: true })
  email!: string;

  @Column({ nullable: true })
  phone!: string;

  @Column({
    type: 'enum',
    enum: MissionaryStatus,
    default: MissionaryStatus.ACTIVE,
  })
  status!: MissionaryStatus;

  @Column({ type: 'date', nullable: true })
  assignedAt!: Date | null;

  @ManyToOne(() => MissionField, (missionField) => missionField.missionaries, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'missionFieldId' })
  missionField!: MissionField | null;

  @Exclude()
  @Column({ type: 'uuid', nullable: true })
  missionFieldId!: string | null;

  @OneToMany(() => FamilyMember, (member) => member.missionary, {
    cascade: true,
  })
  familyMembers!: FamilyMember[];

  @OneToMany(() => MissionaryPosting, 'missionary')
  postings!: MissionaryPosting[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
