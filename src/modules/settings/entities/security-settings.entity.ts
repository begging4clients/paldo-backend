import { Column, Entity, JoinColumn, OneToOne, PrimaryColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity('security_settings')
export class SecuritySettings {
  @PrimaryColumn({ type: 'int' })
  user_id!: number;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'boolean', default: false })
  two_factor_enabled!: boolean;

  @Column({ type: 'boolean', default: false })
  biometric_login!: boolean;

  @Column({ type: 'boolean', default: true })
  login_alerts!: boolean;

  @Column({ type: 'timestamp', nullable: true })
  last_password_change!: Date | null;
}
