import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'crypto';
import { DataSource, IsNull, Repository } from 'typeorm';
import { AppException } from '../../common/exceptions/app.exception';
import { accountNumber } from '../../common/utils/generators';
import { Account } from '../accounts/entities/account.entity';
import { NotificationPreferences } from '../settings/entities/notification-preferences.entity';
import { SecuritySettings } from '../settings/entities/security-settings.entity';
import { UserSettings } from '../settings/entities/user-settings.entity';
import { Role } from '../users/entities/role.entity';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { LoginDto, RefreshDto, RegisterDto } from './dto';
import { UserSession } from './entities/user-session.entity';

export interface ClientMeta {
  ip?: string;
  userAgent?: string;
}

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

@Injectable()
export class AuthService {
  constructor(
    private dataSource: DataSource,
    private jwt: JwtService,
    private config: ConfigService,
    private usersService: UsersService,
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(UserSession) private sessions: Repository<UserSession>,
  ) {}

  async register(dto: RegisterDto, meta: ClientMeta) {
    if (dto.date_of_birth && this.age(dto.date_of_birth) < 18) {
      throw new AppException(
        400,
        'VALIDATION_ERROR',
        'Please review the highlighted fields.',
        { date_of_birth: 'You must be at least 18 years old.' },
      );
    }

    const userId = await this.dataSource.transaction(async (m) => {
      const fields: Record<string, string> = {};
      if (await m.exists(User, { where: { email: dto.email } }))
        fields.email = 'Email already taken.';
      if (await m.exists(User, { where: { username: dto.username } }))
        fields.username = 'Username already taken.';
      if (Object.keys(fields).length) {
        throw new AppException(
          409,
          'VALIDATION_ERROR',
          'Please review the highlighted fields.',
          fields,
        );
      }

      const role = await m.findOneByOrFail(Role, { name: 'customer' });
      const rounds = Number(this.config.get('BCRYPT_ROUNDS')) || 10;
      const user = await m.save(
        m.create(User, {
          role_id: role.role_id,
          full_name: dto.full_name.trim(),
          email: dto.email,
          username: dto.username,
          password_hash: await bcrypt.hash(dto.password, rounds),
          phone: dto.phone ?? null,
          date_of_birth: dto.date_of_birth ?? null,
          address: dto.address ?? null,
        }),
      );

      // the 3 settings rows (1:1) and a zero-balance savings account
      await m.insert(NotificationPreferences, { user_id: user.user_id });
      await m.insert(SecuritySettings, {
        user_id: user.user_id,
        last_password_change: new Date(),
      });
      await m.insert(UserSettings, { user_id: user.user_id });
      await m.insert(Account, {
        user_id: user.user_id,
        account_number: accountNumber(),
        account_type: 'savings',
      });
      return user.user_id;
    });

    return this.issueSession(userId, 'customer', meta);
  }

  async login(dto: LoginDto, meta: ClientMeta) {
    const id = dto.identity.trim().toLowerCase();
    const user = await this.users.findOne({
      where: [{ email: id }, { username: id }],
    });
    const ok = user && (await bcrypt.compare(dto.password, user.password_hash));
    if (!user || !ok) {
      throw new AppException(
        401,
        'INVALID_CREDENTIALS',
        'Incorrect email/username or password.',
      );
    }
    this.assertCanLogin(user);
    return this.issueSession(user.user_id, user.role.name, meta);
  }

  async demoLogin(meta: ClientMeta) {
    const user = await this.users.findOne({ where: { is_demo: true } });
    if (!user)
      throw new AppException(
        404,
        'NOT_FOUND',
        'Demo account is not available.',
      );
    this.assertCanLogin(user);
    return this.issueSession(user.user_id, user.role.name, meta);
  }

  async refresh(dto: RefreshDto, meta: ClientMeta) {
    const session = await this.sessions.findOne({
      where: { refresh_token_hash: sha256(dto.refresh_token) },
      relations: ['user', 'user.role'],
    });
    if (!session || session.revoked_at || session.expires_at < new Date()) {
      throw new AppException(
        401,
        'INVALID_REFRESH_TOKEN',
        'Your session has expired. Please log in again.',
      );
    }
    this.assertCanLogin(session.user);
    session.revoked_at = new Date(); // rotation: the old refresh token dies
    await this.sessions.save(session);
    return this.issueSession(session.user_id, session.user.role.name, meta);
  }

  async logout(userId: number, refreshToken?: string) {
    const where = refreshToken
      ? {
          user_id: userId,
          refresh_token_hash: sha256(refreshToken),
          revoked_at: IsNull(),
        }
      : { user_id: userId, revoked_at: IsNull() }; // no token sent = log out every device
    await this.sessions.update(where, { revoked_at: new Date() });
  }

  forgotPassword() {
    // Out of scope: no email is sent. Same answer whether or not the email exists,
    // so attackers can't use it to discover registered emails.
    return {
      message: 'If that email is registered, we sent reset instructions.',
    };
  }

  // ---------- helpers ----------

  private assertCanLogin(user: User) {
    if (user.status === 'locked') {
      throw new AppException(
        423,
        'ACCOUNT_LOCKED',
        'This account is locked. Please contact support.',
      );
    }
    if (user.status === 'deactivated') {
      throw new AppException(
        403,
        'ACCOUNT_DEACTIVATED',
        'This account has been deactivated and cannot sign in.',
      );
    }
  }

  private async issueSession(userId: number, role: string, meta: ClientMeta) {
    const refresh_token = randomBytes(48).toString('hex');
    const days = Number(this.config.get('REFRESH_TOKEN_DAYS')) || 7;

    // save the session first: its id goes inside the access token as "sid"
    const inserted = await this.sessions.insert({
      user_id: userId,
      refresh_token_hash: sha256(refresh_token),
      ip_address: meta.ip?.slice(0, 45) ?? null,
      user_agent: meta.userAgent?.slice(0, 255) ?? null,
      expires_at: new Date(Date.now() + days * 86_400_000),
    });
    const sid = (inserted.identifiers[0] as { session_id: number }).session_id;

    const access_token = await this.jwt.signAsync({ sub: userId, role, sid });
    const { exp } = this.jwt.decode<{ exp: number }>(access_token);
    return {
      user: await this.usersService.profile(userId),
      access_token,
      refresh_token,
      token_type: 'Bearer',
      expires_at: new Date(exp * 1000).toISOString(),
    };
  }

  private age(dob: string) {
    const d = new Date(dob);
    const now = new Date();
    let a = now.getFullYear() - d.getFullYear();
    if (now < new Date(now.getFullYear(), d.getMonth(), d.getDate())) a--;
    return a;
  }
}
