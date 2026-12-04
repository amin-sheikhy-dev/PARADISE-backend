import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('otps')
export class Otp {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column({ name: 'password_hash' })
  passwordHash: string;

  @Column({ name: 'code_hash' })
  codeHash: string;

  @Column({ name: 'expires_at' })
  expiresAt: Date;

  @Column()
  attempts: number;
}
