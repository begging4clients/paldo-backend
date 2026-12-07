import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationPreferences } from './entities/notification-preferences.entity';
import { SecuritySettings } from './entities/security-settings.entity';
import { UserSettings } from './entities/user-settings.entity';
import { MeSettingsController } from './me-settings.controller';
import { SettingsController } from './settings.controller';
import { SettingsService } from './settings.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      NotificationPreferences,
      SecuritySettings,
      UserSettings,
    ]),
  ],
  controllers: [SettingsController, MeSettingsController],
  providers: [SettingsService],
})
export class SettingsModule {}
