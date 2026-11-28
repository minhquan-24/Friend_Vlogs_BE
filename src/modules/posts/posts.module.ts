import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { Post } from './model/post.model';
import { PostImage } from './model/post-image.model';
import { PostReaction } from './model/post-reaction.model';
import { UploadIntent } from './model/upload-intent.model';
import { PostsService } from './posts.service';
import { PostsController } from './posts.controller';
import { GroupsModule } from '../groups/groups.module';
import { ChallengesModule } from '../challenges/challenges.module';
import { R2Module } from '../r2/r2.module';
import { StorageModule } from '../storage/storage.module';
import { IdempotencyKey } from '../common/model/idempotency-key.model';

@Module({
  imports: [
    SequelizeModule.forFeature([
      Post,
      PostImage,
      PostReaction,
      UploadIntent,
      IdempotencyKey,
    ]),
    GroupsModule,
    ChallengesModule,
    R2Module,
    StorageModule,
  ],
  controllers: [PostsController],
  providers: [PostsService],
  exports: [PostsService, SequelizeModule],
})
export class PostsModule {}
