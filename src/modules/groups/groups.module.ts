import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { Group } from './model/group.model';
import { GroupMembership } from './model/group-membership.model';
import { GroupsService } from './groups.service';
import { GroupsController } from './groups.controller';
import { IdempotencyKey } from '../common/model/idempotency-key.model';

@Module({
  imports: [
    SequelizeModule.forFeature([Group, GroupMembership, IdempotencyKey]),
  ],
  controllers: [GroupsController],
  providers: [GroupsService],
  exports: [GroupsService, SequelizeModule],
})
export class GroupsModule {}
