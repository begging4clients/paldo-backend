import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { InjectRepository } from '@nestjs/typeorm';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { IsNull, Repository } from 'typeorm';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { UserSession } from './entities/user-session.entity';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    @InjectRepository(UserSession) private sessions: Repository<UserSession>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
    });
  }

  // whatever this returns becomes req.user (and @CurrentUser())
  async validate(payload: {
    sub: number;
    role: 'customer' | 'admin';
    sid?: number;
  }): Promise<AuthUser> {
    // tokens made before sessions carried an id must log in again
    if (!payload.sid) throw new UnauthorizedException();

    // a revoked session (logout, device removed, password changed) stops working at once
    const alive = await this.sessions.existsBy({
      session_id: payload.sid,
      user_id: payload.sub,
      revoked_at: IsNull(),
    });
    if (!alive) throw new UnauthorizedException();

    return { userId: payload.sub, role: payload.role, sessionId: payload.sid };
  }
}
