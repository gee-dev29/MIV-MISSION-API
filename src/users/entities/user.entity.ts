import { Exclude } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { FamilyMember } from '../../family-members/entities/family-member.entity';
import { Missionary } from '../../missionaries/entities/missionary.entity';
import { Role } from '../../roles/entities/role.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ unique: true })
  email!: string;

  @Exclude()
  @Column()
  passwordHash!: string;

  @Column()
  name!: string;

  @Column({ type: 'varchar', length: 2048, nullable: true })
  photoUrl!: string | null;

  @Column({ default: true })
  isActive!: boolean;

  @ManyToMany(() => Role, (role) => role.users, { eager: false })
  @JoinTable({
    name: 'user_roles',
    joinColumn: { name: 'userId', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'roleId', referencedColumnName: 'id' },
  })
  roles!: Role[];

  @OneToOne(() => Missionary, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'missionaryId' })
  missionaryProfile!: Missionary | null;

  @Exclude()
  @Column({ type: 'uuid', nullable: true, unique: true })
  missionaryId!: string | null;

  @OneToOne(() => FamilyMember, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'familyMemberId' })
  familyMemberProfile!: FamilyMember | null;

  @Exclude()
  @Column({ type: 'uuid', nullable: true, unique: true })
  familyMemberId!: string | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
