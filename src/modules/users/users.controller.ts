import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { AuthGuard, CurrentUser } from '../common/auth.guard';
import type { JwtPayload } from '../common/jwt.service';

@Controller('me')
@UseGuards(AuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  async getProfile(@CurrentUser() user: JwtPayload) {
    const profile = await this.usersService.findById(user.sub);
    if (!profile) {
      throw new NotFoundException('User profile not found');
    }
    return {
      statusCode: 200,
      id: profile.id,
      email: profile.email,
      displayName: profile.displayName,
    };
  }

  @Patch()
  async updateProfile(
    @CurrentUser('sub') userId: string,
    @Body('displayName') displayName: string,
  ) {
    const updated = await this.usersService.updateDisplayName(userId, displayName);
    return {
      statusCode: 200,
      id: updated.id,
      email: updated.email,
      displayName: updated.displayName,
    };
  }
}
