import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { GroupsService } from './groups.service';
import { AuthGuard, CurrentUser } from '../common/auth.guard';

@Controller('groups')
@UseGuards(AuthGuard)
export class GroupsController {
  constructor(private readonly groupsService: GroupsService) {}

  @Post()
  async createGroup(
    @CurrentUser('sub') userId: string,
    @Body()
    body: {
      name: string;
      idempotencyKey?: string;
    },
  ) {
    return this.groupsService.createGroup(userId, body);
  }

  @Get()
  async listGroups(@CurrentUser('sub') userId: string) {
    return this.groupsService.listGroupsForUser(userId);
  }

  @Post('join')
  @HttpCode(HttpStatus.OK)
  async joinGroup(
    @CurrentUser('sub') userId: string,
    @Body('inviteCode') inviteCode: string,
  ) {
    return this.groupsService.joinGroup(inviteCode, userId);
  }

  @Get(':groupId')
  async getGroupDetail(
    @Param('groupId') groupId: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.groupsService.getGroupDetail(groupId, userId);
  }

  @Post(':groupId/invite/rotate')
  @HttpCode(HttpStatus.OK)
  async rotateInvite(
    @Param('groupId') groupId: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.groupsService.rotateInviteCode(groupId, userId);
  }

  @Patch(':groupId')
  async updateGroup(
    @Param('groupId') groupId: string,
    @CurrentUser('sub') userId: string,
    @Body('name') name: string,
  ) {
    return this.groupsService.updateGroup(groupId, userId, name);
  }

  @Delete(':groupId/members/:targetUserId')
  async removeMember(
    @Param('groupId') groupId: string,
    @Param('targetUserId') targetUserId: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.groupsService.removeMember(groupId, userId, targetUserId);
  }

  @Delete(':groupId')
  async deleteGroup(
    @Param('groupId') groupId: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.groupsService.deleteGroup(groupId, userId);
  }
}
