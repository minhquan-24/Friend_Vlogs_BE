import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { DailyChallenge } from './model/daily-challenge.model';
import { ChallengesService } from './challenges.service';
import { ChallengesController } from './challenges.controller';
import { GroupsModule } from '../groups/groups.module';
import { Post } from '../posts/model/post.model';

@Module({
  imports: [
    SequelizeModule.forFeature([DailyChallenge, Post]),
    GroupsModule,
  ],
  controllers: [ChallengesController],
  providers: [ChallengesService],
  exports: [ChallengesService, SequelizeModule],
})
export class ChallengesModule {}
