import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SecuritySettings } from '../settings/entities/security-settings.entity';
import { Role } from './entities/role.entity';
import { User } from './entities/user.entity';
import { UsersService } from './users.service';

@Module({
  imports: [TypeOrmModule.forFeature([User, Role, SecuritySettings])],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
