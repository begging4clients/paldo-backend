import { Body, Controller, Get, HttpCode, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { ChangePasswordDto, UpdateProfileDto } from './dto';
import { UsersService } from './users.service';

@ApiTags('Profile')
@ApiBearerAuth()
@Controller()
export class MeController {
  constructor(private users: UsersService) {}

  @Get(['users/me', 'me'])
  me(@CurrentUser() u: AuthUser) {
    return this.users.profile(u.userId);
  }

  @Patch(['users/me', 'me'])
  update(@CurrentUser() u: AuthUser, @Body() dto: UpdateProfileDto) {
    return this.users.updateProfile(u.userId, dto);
  }

  @Patch('users/me/password')
  @HttpCode(204)
  changePassword(@CurrentUser() u: AuthUser, @Body() dto: ChangePasswordDto) {
    return this.users.changePassword(u.userId, u.sessionId, dto);
  }

  // the frontend's version: 200 with the new date, 422 for a wrong password
  @Post('me/change-password')
  @HttpCode(200)
  async changePasswordForFrontend(
    @CurrentUser() u: AuthUser,
    @Body() dto: ChangePasswordDto,
  ) {
    await this.users.changePassword(u.userId, u.sessionId, dto, true);
    const profile = await this.users.profile(u.userId);
    return { last_password_change: profile.last_password_change };
  }
}
