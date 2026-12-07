import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import type { JwtSignOptions } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { UserSession } from './entities/user-session.entity';
import { JwtStrategy } from './jwt.strategy';
import { SessionsController } from './sessions.controller';

@Module({
  imports: [
    UsersModule,
    PassportModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (c: ConfigService) => ({
        secret: c.getOrThrow<string>('JWT_ACCESS_SECRET'),
        signOptions: {
          // accepts strings like '15m'
          expiresIn: c.get<string>(
            'JWT_ACCESS_EXPIRES',
            '15m',
          ) as JwtSignOptions['expiresIn'],
        },
      }),
    }),
    TypeOrmModule.forFeature([User, UserSession]),
  ],
  controllers: [AuthController, SessionsController],
  providers: [AuthService, JwtStrategy],
})
export class AuthModule {}
