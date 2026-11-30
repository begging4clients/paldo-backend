import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Account } from '../accounts/entities/account.entity';
import { UserSession } from '../auth/entities/user-session.entity';
import { SecuritySettings } from '../settings/entities/security-settings.entity';
import { Role } from './entities/role.entity';
import { User } from './entities/user.entity';
import { UsersService } from './users.service';
import { AdminUsersController } from './admin-users.controller';
import { MeController } from './me.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      Role,
      SecuritySettings,
      UserSession,
      Account,
    ]),
  ],
  controllers: [MeController, AdminUsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
