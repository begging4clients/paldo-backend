import {
  Check,
  Column,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity('user_settings')
@Check(`"theme" IN ('light','dark','system')`)
@Check(`"language" IN ('en','fil')`)
export class UserSettings {
  @PrimaryColumn({ type: 'int' })
  user_id!: number;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'varchar', length: 10, default: 'light' })
  theme!: 'light' | 'dark' | 'system';

  @Column({ type: 'boolean', default: false })
  balance_hidden!: boolean;

  @Column({ type: 'varchar', length: 5, default: 'en' })
  language!: 'en' | 'fil';
}
