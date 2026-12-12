import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { DataSource, IsNull, Not, Repository } from 'typeorm';
import { paginate } from '../../common/dto/pagination.dto';
import { AppException } from '../../common/exceptions/app.exception';
import { Account } from '../accounts/entities/account.entity';
import { UserSession } from '../auth/entities/user-session.entity';
import { SecuritySettings } from '../settings/entities/security-settings.entity';
import { ChangePasswordDto, ListUsersDto, UpdateProfileDto } from './dto';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    private dataSource: DataSource,
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(SecuritySettings)
    private security: Repository<SecuritySettings>,
    @InjectRepository(UserSession) private sessions: Repository<UserSession>,
    @InjectRepository(Account) private accounts: Repository<Account>,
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

  async updateProfile(userId: number, dto: UpdateProfileDto) {
    if (dto.date_of_birth && !this.isAdult(dto.date_of_birth)) {
      throw this.fieldError(
        400,
        'date_of_birth',
        'You must be at least 18 years old.',
      );
    }

    // email and username must stay unique; report every clash at once
    const taken: Record<string, string> = {};
    if (dto.email) {
      const clash = await this.users.findOne({ where: { email: dto.email } });
      if (clash && clash.user_id !== userId) {
        taken.email = 'Email already taken.';
      }
    }
    if (dto.username) {
      const clash = await this.users.findOne({
        where: { username: dto.username },
      });
      if (clash && clash.user_id !== userId) {
        taken.username = 'Username already taken.';
      }
    }
    if (Object.keys(taken).length) {
      throw new AppException(
        409,
        'VALIDATION_ERROR',
        'Please review the highlighted fields.',
        taken,
      );
    }

    // keep only the fields that were actually sent
    const changes: UpdateProfileDto = Object.fromEntries(
      Object.entries(dto).filter(([, value]) => value !== undefined),
    );
    if (Object.keys(changes).length) {
      await this.users.update({ user_id: userId }, changes);
    }
    return this.profile(userId);
  }

  async changePassword(
    userId: number,
    sessionId: number,
    dto: ChangePasswordDto,
    frontendStyle = false,
  ) {
    const user = await this.users.findOneByOrFail({ user_id: userId });
    if (!(await bcrypt.compare(dto.current_password, user.password_hash))) {
      // the frontend expects 422 INVALID_PASSWORD; the original route keeps 400
      throw frontendStyle
        ? new AppException(422, 'INVALID_PASSWORD', 'Incorrect password.', {
            current_password: 'Current password is incorrect.',
          })
        : this.fieldError(
            400,
            'current_password',
            'Current password is incorrect.',
          );
    }
    if (dto.new_password === dto.current_password) {
      throw frontendStyle
        ? new AppException(
            422,
            'VALIDATION_ERROR',
            'Please review the highlighted fields.',
            {
              new_password:
                'Choose a password different from your current one.',
            },
          )
        : this.fieldError(
            400,
            'new_password',
            'Choose a password different from your current one.',
          );
    }
    const rounds = Number(process.env.BCRYPT_ROUNDS) || 10;
    const password_hash = await bcrypt.hash(dto.new_password, rounds);

    await this.dataSource.transaction(async (m) => {
      await m.update(User, { user_id: userId }, { password_hash });
      await m.update(
        SecuritySettings,
        { user_id: userId },
        { last_password_change: new Date() },
      );
      // log out every other device; the one changing the password stays signed in
      await m.update(
        UserSession,
        {
          user_id: userId,
          revoked_at: IsNull(),
          session_id: Not(sessionId),
        },
        { revoked_at: new Date() },
      );
    });
  }

  async list(dto: ListUsersDto) {
    const qb = this.users
      .createQueryBuilder('u')
      .leftJoinAndSelect('u.role', 'r')
      .orderBy('u.created_at', 'DESC')
      .skip((dto.page - 1) * dto.limit)
      .take(dto.limit);
    if (dto.status) {
      qb.andWhere('u.status = :status', { status: dto.status });
    }
    if (dto.q) {
      qb.andWhere(
        '(u.full_name ILIKE :q OR u.email ILIKE :q OR u.username ILIKE :q)',
        { q: `%${dto.q}%` },
      );
    }
    const [rows, total] = await qb.getManyAndCount();
    return paginate(rows, total, dto); // password_hash is hidden by @Exclude
  }

  async findOneForAdmin(id: number) {
    const profile = await this.profile(id);
    const accounts = await this.accounts.find({
      where: { user_id: id },
      order: { created_at: 'ASC' },
    });
    return { ...profile, accounts };
  }

  async setStatus(adminId: number, id: number, status: User['status']) {
    if (adminId === id) {
      throw new AppException(
        422,
        'UNPROCESSABLE',
        'You cannot change your own status.',
      );
    }
    const user = await this.users.findOneBy({ user_id: id });
    if (!user) throw new AppException(404, 'NOT_FOUND', 'User not found.');
    await this.users.update({ user_id: id }, { status });
    if (status !== 'active') {
      await this.sessions.update(
        { user_id: id, revoked_at: IsNull() },
        { revoked_at: new Date() },
      );
    }
    return this.profile(id);
  }

  // ---------- helpers ----------

  private fieldError(status: number, field: string, message: string) {
    return new AppException(
      status,
      'VALIDATION_ERROR',
      'Please review the highlighted fields.',
      { [field]: message },
    );
  }

  private isAdult(dob: string) {
    const cutoff = new Date();
    cutoff.setFullYear(cutoff.getFullYear() - 18);
    return new Date(dob) <= cutoff;
  }
}
