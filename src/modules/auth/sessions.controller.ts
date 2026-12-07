import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsNull, Not, Repository } from 'typeorm';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { AppException } from '../../common/exceptions/app.exception';
import { UserSession } from './entities/user-session.entity';

// "Chrome on Windows" from the browser's user agent text
const deviceName = (ua: string) => {
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /Chrome\//.test(ua)
      ? 'Chrome'
      : /Firefox\//.test(ua)
        ? 'Firefox'
        : /Safari\//.test(ua)
          ? 'Safari'
          : 'Browser';
  const os = /Windows/.test(ua)
    ? 'Windows'
    : /Android/.test(ua)
      ? 'Android'
      : /iPhone|iPad/.test(ua)
        ? 'iOS'
        : /Mac OS/.test(ua)
          ? 'Mac'
          : /Linux/.test(ua)
            ? 'Linux'
            : 'unknown OS';
  return `${browser} on ${os}`;
};

@ApiTags('Sessions')
@ApiBearerAuth()
@Controller('sessions')
export class SessionsController {
  constructor(
    @InjectRepository(UserSession) private sessions: Repository<UserSession>,
  ) {}

  // the logged-in devices: this one first, then newest
  @Get()
  async list(@CurrentUser() user: AuthUser) {
    const rows = await this.sessions.find({
      where: { user_id: user.userId },
      order: { created_at: 'DESC' },
      take: 20,
    });
    return rows
      .map((s) => ({
        session_id: s.session_id,
        device_name: deviceName(s.user_agent ?? ''),
        ip_address: s.ip_address,
        created_at: s.created_at,
        expires_at: s.expires_at,
        revoked_at: s.revoked_at,
        is_current: s.session_id === user.sessionId,
      }))
      .sort((a, b) => Number(b.is_current) - Number(a.is_current));
  }

  // log out every other device (the frontend sends ?exclude_current=true)
  @Delete()
  async revokeOthers(@CurrentUser() user: AuthUser) {
    const res = await this.sessions.update(
      {
        user_id: user.userId,
        revoked_at: IsNull(),
        session_id: Not(user.sessionId),
      },
      { revoked_at: new Date() },
    );
    return { revoked: res.affected ?? 0 };
  }

  // log out one other device
  @Delete(':id')
  @HttpCode(204)
  async revoke(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    if (id === user.sessionId) {
      throw new AppException(
        422,
        'CURRENT_SESSION',
        'Use Log out to end this session.',
      );
    }
    const res = await this.sessions.update(
      { session_id: id, user_id: user.userId, revoked_at: IsNull() },
      { revoked_at: new Date() },
    );
    if (!res.affected) {
      throw new AppException(404, 'SESSION_NOT_FOUND', 'Session not found.');
    }
  }
}
