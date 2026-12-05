import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ChallengesService } from './challenges.service';
import { AuthGuard, CurrentUser } from '../common/auth.guard';

@Controller('groups/:groupId/challenges')
@UseGuards(AuthGuard)
export class ChallengesController {
  constructor(private readonly challengesService: ChallengesService) {}

  @Post()
  async createChallenge(
    @Param('groupId') groupId: string,
    @CurrentUser('sub') userId: string,
    @Body('prompt') prompt: string,
    @Body('date') date?: string,
  ) {
    return this.challengesService.createChallenge(groupId, userId, prompt, date);
  }

  @Get('today')
  async getTodayChallenges(
    @Param('groupId') groupId: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.challengesService.getTodayChallenges(groupId, userId);
  }

  @Get('calendar')
  async getCalendarChallenges(
    @Param('groupId') groupId: string,
    @Query('month') month: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.challengesService.getCalendarChallenges(groupId, userId, month);
  }

  @Get()
  async getChallengesForDate(
    @Param('groupId') groupId: string,
    @Query('date') date: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.challengesService.getChallengesForDate(groupId, userId, date);
  }
}
