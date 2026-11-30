import { Column, Entity, JoinColumn, OneToOne, PrimaryColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity('notification_preferences')
export class NotificationPreferences {
  @PrimaryColumn({ type: 'int' })
  user_id!: number;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'boolean', default: true })
  email_enabled!: boolean;

  @Column({ type: 'boolean', default: false })
  sms_enabled!: boolean;

  @Column({ type: 'boolean', default: true })
  push_enabled!: boolean;

  @Column({ type: 'boolean', default: true })
  transaction_alerts!: boolean;

  @Column({ type: 'boolean', default: true })
  bill_reminders!: boolean;

  @Column({ type: 'boolean', default: false })
  promotions!: boolean;
}
