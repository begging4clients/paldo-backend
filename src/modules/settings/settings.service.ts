import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { UpdateSettingsDto } from './dto/update-settings.dto';
import { NotificationPreferences } from './entities/notification-preferences.entity';
import { SecuritySettings } from './entities/security-settings.entity';
import { UserSettings } from './entities/user-settings.entity';

// hides the internal id columns
const strip = (row: object) =>
  Object.fromEntries(
    Object.entries(row).filter(([key]) => key !== 'user_id' && key !== 'user'),
  );

// keeps only the fields that were actually sent (null and undefined are skipped)
const defined = <T extends object>(patch?: T) =>
  Object.fromEntries(
    Object.entries(patch ?? {}).filter(
      ([, value]) => value !== undefined && value !== null,
    ),
  ) as Partial<T>;

@Injectable()
export class SettingsService {
  constructor(
    private dataSource: DataSource,
    @InjectRepository(NotificationPreferences)
    private notif: Repository<NotificationPreferences>,
    @InjectRepository(SecuritySettings)
    private security: Repository<SecuritySettings>,
    @InjectRepository(UserSettings)
    private display: Repository<UserSettings>,
  ) {}

  async get(userId: number) {
    const [notifications, security, display] = await Promise.all([
      this.notif.findOneByOrFail({ user_id: userId }),
      this.security.findOneByOrFail({ user_id: userId }),
      this.display.findOneByOrFail({ user_id: userId }),
    ]);
    return {
      notifications: strip(notifications),
      security: strip(security),
      display: strip(display),
    };
  }

  async update(userId: number, dto: UpdateSettingsDto) {
    const notifications = defined(dto.notifications);
    const security = defined(dto.security);
    const display = defined(dto.display);
    const where = { user_id: userId };

    await this.dataSource.transaction(async (m) => {
      if (Object.keys(notifications).length) {
        await m.update(NotificationPreferences, where, notifications);
      }
      if (Object.keys(security).length) {
        await m.update(SecuritySettings, where, security);
      }
      if (Object.keys(display).length) {
        await m.update(UserSettings, where, display);
      }
    });
    return this.get(userId);
  }
}
