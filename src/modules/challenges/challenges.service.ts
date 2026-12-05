import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { DailyChallenge } from './model/daily-challenge.model';
import { Post } from '../posts/model/post.model';
import { PostImage } from '../posts/model/post-image.model';
import { GroupsService } from '../groups/groups.service';
import { Op } from 'sequelize';

@Injectable()
export class ChallengesService {
  constructor(
    @InjectModel(DailyChallenge)
    private readonly challengeModel: typeof DailyChallenge,
    @InjectModel(Post)
    private readonly postModel: typeof Post,
    private readonly groupsService: GroupsService,
  ) {}

  getTodayUtcString(): string {
    const now = new Date();
    return now.toISOString().split('T')[0];
  }

  async seedDefaultChallengesIfNeeded() {
    const today = this.getTodayUtcString();
    const count = await this.challengeModel.count({
      where: { challengeDate: today },
    });

    if (count === 0) {
      await this.challengeModel.create<DailyChallenge>({
        challengeDate: today,
        displayOrder: 1,
        prompt: 'Share one small thing that made today easier',
      } as any);
    }
  }

  async getTodayChallenges(groupId: string, userId: string) {
    await this.groupsService.checkMembership(groupId, userId);
    await this.seedDefaultChallengesIfNeeded();

    const today = this.getTodayUtcString();
    const challenges = await this.challengeModel.findAll({
      where: { challengeDate: today },
      order: [['displayOrder', 'ASC']],
    });

    const challengeIds = challenges.map((c) => c.id);
    const userPosts = await this.postModel.findAll({
      where: {
        groupId,
        authorId: userId,
        challengeId: { [Op.in]: challengeIds },
      },
      include: [PostImage],
    });

    const postMap = new Map<string, Post>();
    userPosts.forEach((p) => postMap.set(p.challengeId, p));

    return {
      date: today,
      items: challenges.map((c) => {
        const post = postMap.get(c.id);
        return {
          challengeId: c.id,
          displayOrder: c.displayOrder,
          challengeDescription: c.prompt,
          prompt: c.prompt,
          submission: post
            ? {
                id: post.id,
                caption: post.caption,
                imageUrl: post.image?.imageUrl || '',
                createdAt: post.createdAt,
              }
            : null,
        };
      }),
    };
  }

  async getCalendarChallenges(
    groupId: string,
    userId: string,
    monthStr?: string,
  ) {
    await this.groupsService.checkMembership(groupId, userId);
    await this.seedDefaultChallengesIfNeeded();

    const today = this.getTodayUtcString();
    let whereClause: any = {
      challengeDate: { [Op.lte]: today },
    };

    if (monthStr && /^\d{4}-\d{2}$/.test(monthStr)) {
      whereClause = {
        challengeDate: {
          [Op.and]: [
            { [Op.lte]: today },
            { [Op.gte]: `${monthStr}-01` },
            { [Op.lte]: `${monthStr}-31` },
          ],
        },
      };
    }

    const challenges = await this.challengeModel.findAll({
      where: whereClause,
      order: [['challengeDate', 'ASC']],
    });

    const dateCounts: Record<string, number> = {};
    challenges.forEach((c) => {
      dateCounts[c.challengeDate] = (dateCounts[c.challengeDate] || 0) + 1;
    });

    return Object.entries(dateCounts).map(([date, count]) => ({
      date,
      challengeCount: count,
    }));
  }

  async getChallengesForDate(
    groupId: string,
    userId: string,
    dateStr: string,
  ) {
    await this.groupsService.checkMembership(groupId, userId);
    const today = this.getTodayUtcString();

    if (dateStr > today) {
      return [];
    }

    if (dateStr === today) {
      await this.seedDefaultChallengesIfNeeded();
    }

    const challenges = await this.challengeModel.findAll({
      where: { challengeDate: dateStr },
      order: [['displayOrder', 'ASC']],
    });

    const challengeIds = challenges.map((c) => c.id);
    const userPosts = await this.postModel.findAll({
      where: {
        groupId,
        authorId: userId,
        challengeId: { [Op.in]: challengeIds },
      },
      include: [PostImage],
    });

    const postMap = new Map<string, Post>();
    userPosts.forEach((p) => postMap.set(p.challengeId, p));

    const allGroupPosts = await this.postModel.findAll({
      where: {
        groupId,
        challengeId: { [Op.in]: challengeIds },
      },
      attributes: ['challengeId'],
    });

    const postCountMap: Record<string, number> = {};
    allGroupPosts.forEach((p) => {
      postCountMap[p.challengeId] = (postCountMap[p.challengeId] || 0) + 1;
    });

    return challenges.map((c) => {
      const post = postMap.get(c.id);
      return {
        challengeId: c.id,
        displayOrder: c.displayOrder,
        challengeDescription: c.prompt,
        prompt: c.prompt,
        postCount: postCountMap[c.id] || 0,
        submission: post
          ? {
              id: post.id,
              caption: post.caption,
              imageUrl: post.image?.imageUrl || '',
              createdAt: post.createdAt,
            }
          : null,
      };
    });
  }

  async findById(challengeId: string): Promise<DailyChallenge | null> {
    return this.challengeModel.findByPk(challengeId);
  }

  async createChallenge(
    groupId: string,
    userId: string,
    prompt: string,
    date?: string,
  ) {
    const membership = await this.groupsService.checkMembership(groupId, userId);
    if (membership.role !== 'OWNER') {
      throw new ForbiddenException('Only the crew owner can set daily challenges');
    }
    if (!prompt || !prompt.trim()) {
      throw new BadRequestException('Challenge prompt is required');
    }

    const targetDate =
      date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : this.getTodayUtcString();

    // One challenge per day: update existing challenge for targetDate if present, else create
    const existing = await this.challengeModel.findOne({
      where: { challengeDate: targetDate },
      order: [['displayOrder', 'ASC']],
    });

    let savedChallenge: DailyChallenge;
    if (existing) {
      existing.prompt = prompt.trim();
      await existing.save();
      savedChallenge = existing;
    } else {
      savedChallenge = await this.challengeModel.create<DailyChallenge>({
        challengeDate: targetDate,
        displayOrder: 1,
        prompt: prompt.trim(),
      } as any);
    }

    return {
      challengeId: savedChallenge.id,
      challengeDate: savedChallenge.challengeDate,
      displayOrder: savedChallenge.displayOrder,
      challengeDescription: savedChallenge.prompt,
      prompt: savedChallenge.prompt,
      submission: null,
      postCount: 0,
    };
  }
}
