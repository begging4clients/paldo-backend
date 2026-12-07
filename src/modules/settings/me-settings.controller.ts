import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { DisplayPatch, NotificationsPatch } from './dto/update-settings.dto';
import { SettingsService } from './settings.service';

class FlatSecurityDto {
  @ApiPropertyOptional() @IsOptional() @IsBoolean() two_factor?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() biometric?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() login_alerts?: boolean;
}

// renames the database columns to the keys the frontend uses
const toSecurity = (s: Record<string, unknown>) => ({
  two_factor: s.two_factor_enabled,
  biometric: s.biometric_login,
  login_alerts: s.login_alerts,
  last_password_change: s.last_password_change,
});

@ApiTags('Settings')
@ApiBearerAuth()
@Controller('me')
export class MeSettingsController {
  constructor(private settings: SettingsService) {}

  @Get('notification-preferences')
  async getNotifications(@CurrentUser() u: AuthUser) {
    return (await this.settings.get(u.userId)).notifications;
  }

  @Patch('notification-preferences')
  async patchNotifications(
    @CurrentUser() u: AuthUser,
    @Body() dto: NotificationsPatch,
  ) {
    const res = await this.settings.update(u.userId, { notifications: dto });
    return res.notifications;
  }

  @Get('security')
  async getSecurity(@CurrentUser() u: AuthUser) {
    return toSecurity((await this.settings.get(u.userId)).security);
  }

  @Patch('security')
  async patchSecurity(
    @CurrentUser() u: AuthUser,
    @Body() dto: FlatSecurityDto,
  ) {
    const res = await this.settings.update(u.userId, {
      security: {
        two_factor_enabled: dto.two_factor,
        biometric_login: dto.biometric,
        login_alerts: dto.login_alerts,
      },
    });
    return toSecurity(res.security);
  }

  @Get('settings')
  async getDisplay(@CurrentUser() u: AuthUser) {
    return (await this.settings.get(u.userId)).display;
  }

  @Patch('settings')
  async patchDisplay(@CurrentUser() u: AuthUser, @Body() dto: DisplayPatch) {
    const res = await this.settings.update(u.userId, { display: dto });
    return res.display;
  }
}
