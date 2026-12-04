import { Column, CreateDateColumn, Entity, Index, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Reservation } from '../../reservations/entities/reservation.entity.js';
import type { Relation } from 'typeorm';

export enum Role {
  User = 'user',
  Admin = 'admin',
  Owner = 'owner',
}

@Entity('users')
@Index('only_one_owner', ['role'], { unique: true, where: `"role" = 'owner'` })
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // nullable: false پیشفرضه - یعنی نمیتونه خالی باشه
  @Column({ unique: true })
  email: string;

  @Column({ select: false })
  password: string;

  @Column({ type: 'enum', enum: Role })
  role: Role;

  @CreateDateColumn({ name: 'created_at', type: 'date' })
  createdAt: string;

  @UpdateDateColumn({ name: 'updated_at', type: 'date' })
  updatedAt: string;

  @OneToMany(() => Reservation, (reservation) => reservation.user)
  reservations: Relation<Reservation[]>;
}
