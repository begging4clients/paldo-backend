import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AppException } from '../../common/exceptions/app.exception';
import { SecuritySettings } from '../settings/entities/security-settings.entity';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(SecuritySettings)
    private security: Repository<SecuritySettings>,
  ) {}

  /** The one user shape the API ever returns (matches the frontend's fromApiUser). */
  async profile(userId: number) {
    const u = await this.users.findOne({ where: { user_id: userId } });
    if (!u) throw new AppException(404, 'NOT_FOUND', 'User not found.');
    const s = await this.security.findOne({ where: { user_id: userId } });
    return {
      user_id: u.user_id,
      full_name: u.full_name,
      email: u.email,
      username: u.username,
      phone: u.phone,
      date_of_birth: u.date_of_birth,
      address: u.address,
      avatar_url: u.avatar_url,
      role: u.role.name, // 'customer' | 'admin'
      status: u.status,
      is_demo: u.is_demo,
      created_at: u.created_at,
      last_password_change: s?.last_password_change ?? u.created_at,
    };
  }
}
