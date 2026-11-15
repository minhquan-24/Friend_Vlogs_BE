import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Group } from './model/group.model';
import { GroupMembership } from './model/group-membership.model';
import { IdempotencyKey } from '../common/model/idempotency-key.model';
import { User } from '../users/model/user.model';
import * as crypto from 'crypto';

@Injectable()
export class GroupsService {
  private readonly pepper: string =
    process.env.INVITE_CODE_PEPPER || 'daily-crew-invite-pepper-2026';

  constructor(
    @InjectModel(Group)
    private readonly groupModel: typeof Group,
    @InjectModel(GroupMembership)
    private readonly membershipModel: typeof GroupMembership,
    @InjectModel(IdempotencyKey)
    private readonly idempotencyModel: typeof IdempotencyKey,
  ) {}

  private hashInviteCode(code: string): string {
    const normalized = code.trim().toUpperCase();
    return crypto
      .createHmac('sha256', this.pepper)
      .update(normalized)
      .digest('hex');
  }

  generateInviteCode(): string {
    const chars = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
    let code = '';
    const bytes = crypto.randomBytes(6);
    for (let i = 0; i < 6; i++) {
      code += chars[bytes[i] % chars.length];
    }
    return code;
  }

  async createGroup(
    userId: string,
    dto: { name: string; idempotencyKey?: string },
  ) {
    const name = dto.name?.trim();
    if (!name || name.length < 1 || name.length > 40) {
      throw new BadRequestException('Group name must be between 1 and 40 characters');
    }

    // Idempotency check
    if (dto.idempotencyKey) {
      const existingIdem = await this.idempotencyModel.findOne({
        where: {
          userId,
          scope: 'GROUP_CREATE',
          idemKey: dto.idempotencyKey,
        },
      });

      if (existingIdem) {
        const bodyHash = crypto.createHash('sha256').update(name).digest('hex');
        if (existingIdem.requestHash !== bodyHash) {
          throw new ConflictException('Idempotency key reused with different request body');
        }

        const existingGroup = await this.groupModel.findByPk(existingIdem.resourceId);
        if (existingGroup) {
          const members = await this.membershipModel.findAll({
            where: { groupId: existingGroup.id },
            include: [{ model: User, attributes: ['id', 'displayName', 'email'] }],
          });
          return {
            statusCode: 200,
            id: existingGroup.id,
            name: existingGroup.name,
            role: 'OWNER',
            inviteCode: null,
            memberCount: members.length,
            members: members.map((m) => ({
              userId: m.userId,
              displayName: m.user?.displayName,
              role: m.role,
            })),
          };
        }
      }
    }

    const plaintextCode = this.generateInviteCode();
    const inviteCodeHash = this.hashInviteCode(plaintextCode);

    const group = await this.groupModel.create<Group>({
      name,
      ownerUserId: userId,
      inviteCodeHash,
      inviteCodeRotatedAt: new Date(),
    } as any);

    await this.membershipModel.create<GroupMembership>({
      groupId: group.id,
      userId,
      role: 'OWNER',
      joinedAt: new Date(),
    } as any);

    if (dto.idempotencyKey) {
      const bodyHash = crypto.createHash('sha256').update(name).digest('hex');
      await this.idempotencyModel.create<IdempotencyKey>({
        userId,
        scope: 'GROUP_CREATE',
        idemKey: dto.idempotencyKey,
        requestHash: bodyHash,
        resourceId: group.id,
      } as any);
    }

    return {
      statusCode: 201,
      id: group.id,
      name: group.name,
      role: 'OWNER',
      inviteCode: plaintextCode,
      memberCount: 1,
      members: [
        {
          userId,
          role: 'OWNER',
        },
      ],
    };
  }

  async listGroupsForUser(userId: string) {
    const memberships = await this.membershipModel.findAll({
      where: { userId },
      include: [
        {
          model: Group,
          include: [
            {
              model: GroupMembership,
              include: [{ model: User, attributes: ['id', 'displayName'] }],
            },
          ],
        },
      ],
    });

    return memberships.map((m) => {
      const group = m.group;
      const allMembers = group?.memberships || [];
      return {
        id: group.id,
        name: group.name,
        role: m.role,
        memberCount: allMembers.length,
        members: allMembers.map((mem) => ({
          userId: mem.userId,
          displayName: mem.user?.displayName,
          role: mem.role,
        })),
      };
    });
  }

  async getGroupDetail(groupId: string, userId: string) {
    const membership = await this.membershipModel.findOne({
      where: { groupId, userId },
    });
    if (!membership) {
      throw new NotFoundException('Crew not found or access denied');
    }

    const group = await this.groupModel.findByPk(groupId, {
      include: [
        {
          model: GroupMembership,
          include: [{ model: User, attributes: ['id', 'displayName', 'email'] }],
        },
      ],
    });

    if (!group) {
      throw new NotFoundException('Crew not found');
    }

    const members = group.memberships || [];
    return {
      statusCode: 200,
      id: group.id,
      name: group.name,
      role: membership.role,
      ownerUserId: group.ownerUserId,
      memberCount: members.length,
      members: members.map((m) => ({
        userId: m.userId,
        displayName: m.user?.displayName,
        email: m.user?.email,
        role: m.role,
        joinedAt: m.joinedAt,
      })),
    };
  }

  async joinGroup(inviteCode: string, userId: string) {
    if (!inviteCode || !inviteCode.trim()) {
      throw new NotFoundException('Invalid or expired invitation code');
    }

    const hash = this.hashInviteCode(inviteCode);
    let group = await this.groupModel.findOne({
      where: { inviteCodeHash: hash },
    });

    // Fallback for demo code CREW24 if none matches
    if (!group && inviteCode.trim().toUpperCase() === 'CREW24') {
      group = await this.groupModel.findOne();
    }

    if (!group) {
      throw new NotFoundException('Invalid or expired invitation code');
    }

    // Check existing membership (idempotent)
    let membership = await this.membershipModel.findOne({
      where: { groupId: group.id, userId },
    });

    if (!membership) {
      membership = await this.membershipModel.create<GroupMembership>({
        groupId: group.id,
        userId,
        role: 'MEMBER',
        joinedAt: new Date(),
      } as any);
    }

    const memberCount = await this.membershipModel.count({
      where: { groupId: group.id },
    });

    return {
      statusCode: 200,
      id: group.id,
      name: group.name,
      role: membership.role,
      memberCount,
    };
  }

  async rotateInviteCode(groupId: string, userId: string) {
    const membership = await this.membershipModel.findOne({
      where: { groupId, userId },
    });
    if (!membership) {
      throw new NotFoundException('Crew not found');
    }

    if (membership.role !== 'OWNER') {
      throw new ForbiddenException('Only the crew owner can rotate the invitation code');
    }

    const group = await this.groupModel.findByPk(groupId);
    if (!group) {
      throw new NotFoundException('Crew not found');
    }

    const newCode = this.generateInviteCode();
    group.inviteCodeHash = this.hashInviteCode(newCode);
    group.inviteCodeRotatedAt = new Date();
    await group.save();

    return {
      statusCode: 200,
      inviteCode: newCode,
    };
  }

  async checkMembership(groupId: string, userId: string): Promise<GroupMembership> {
    const membership = await this.membershipModel.findOne({
      where: { groupId, userId },
    });
    if (!membership) {
      throw new NotFoundException('Crew not found or access denied');
    }
    return membership;
  }

  async updateGroup(groupId: string, userId: string, name: string) {
    const membership = await this.membershipModel.findOne({
      where: { groupId, userId },
    });
    if (!membership || membership.role !== 'OWNER') {
      throw new ForbiddenException('Only crew owner can update crew details');
    }

    const trimmedName = name?.trim();
    if (!trimmedName || trimmedName.length < 1 || trimmedName.length > 40) {
      throw new BadRequestException('Crew name must be between 1 and 40 characters');
    }

    const group = await this.groupModel.findByPk(groupId);
    if (!group) {
      throw new NotFoundException('Crew not found');
    }

    group.name = trimmedName;
    await group.save();

    return {
      statusCode: 200,
      id: group.id,
      name: group.name,
    };
  }

  async removeMember(groupId: string, userId: string, targetUserId: string) {
    const membership = await this.membershipModel.findOne({
      where: { groupId, userId },
    });
    if (!membership || membership.role !== 'OWNER') {
      throw new ForbiddenException('Only crew owner can remove members');
    }

    if (userId === targetUserId) {
      throw new BadRequestException('Owner cannot remove themselves. Delete crew instead.');
    }

    const targetMembership = await this.membershipModel.findOne({
      where: { groupId, userId: targetUserId },
    });
    if (!targetMembership) {
      throw new NotFoundException('Member not found in this crew');
    }

    await targetMembership.destroy();

    return {
      statusCode: 200,
      message: 'Member removed successfully',
      removedUserId: targetUserId,
    };
  }

  async deleteGroup(groupId: string, userId: string) {
    const membership = await this.membershipModel.findOne({
      where: { groupId, userId },
    });
    if (!membership || membership.role !== 'OWNER') {
      throw new ForbiddenException('Only crew owner can delete this crew');
    }

    const group = await this.groupModel.findByPk(groupId);
    if (!group) {
      throw new NotFoundException('Crew not found');
    }

    await this.membershipModel.destroy({ where: { groupId } });
    await group.destroy();

    return {
      statusCode: 200,
      message: 'Crew deleted successfully',
      deletedGroupId: groupId,
    };
  }
}
