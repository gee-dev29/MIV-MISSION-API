import { Exclude } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Missionary } from '../../missionaries/entities/missionary.entity';

export enum FamilyRelationship {
  SPOUSE = 'spouse',
  CHILD = 'child',
  OTHER = 'other',
}

@Entity('family_members')
export class FamilyMember {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  fullName!: string;

  @Column({ type: 'enum', enum: FamilyRelationship })
  relationship!: FamilyRelationship;

  @Column({ type: 'date', nullable: true })
  dateOfBirth!: Date;

  @Column({ nullable: true })
  photoUrl!: string;

  @ManyToOne(() => Missionary, (missionary) => missionary.familyMembers, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'missionaryId' })
  missionary!: Missionary;

  @Exclude()
  @Column()
  missionaryId!: string;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
