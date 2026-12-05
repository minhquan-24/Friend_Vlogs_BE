import 'multer';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Post } from './model/post.model';
import { PostImage } from './model/post-image.model';
import { PostReaction } from './model/post-reaction.model';
import { UploadIntent } from './model/upload-intent.model';
import { GroupsService } from '../groups/groups.service';
import { ChallengesService } from '../challenges/challenges.service';
import { User } from '../users/model/user.model';
import { DailyChallenge } from '../challenges/model/daily-challenge.model';
import { IdempotencyKey } from '../common/model/idempotency-key.model';
import { R2Service } from '../r2/r2.service';
import { StorageService } from '../storage/storage.service';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class PostsService {
  private readonly uploadDir = path.join(process.cwd(), 'uploads');

  constructor(
    @InjectModel(Post)
    private readonly postModel: typeof Post,
    @InjectModel(PostImage)
    private readonly postImageModel: typeof PostImage,
    @InjectModel(PostReaction)
    private readonly reactionModel: typeof PostReaction,
    @InjectModel(UploadIntent)
    private readonly uploadIntentModel: typeof UploadIntent,
    @InjectModel(IdempotencyKey)
    private readonly idempotencyModel: typeof IdempotencyKey,
    private readonly groupsService: GroupsService,
    private readonly challengesService: ChallengesService,
    private readonly r2Service: R2Service,
    private readonly storageService: StorageService,
  ) {
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  async createUploadIntent(
    groupId: string,
    userId: string,
    dto: {
      challengeId: string;
      mimeType?: string;
      byteSize?: number;
      width?: number;
      height?: number;
      idempotencyKey?: string;
    },
  ) {
    await this.groupsService.checkMembership(groupId, userId);

    const challenge = await this.challengesService.findById(dto.challengeId);
    if (!challenge) {
      throw new NotFoundException('Challenge not found');
    }

    const today = this.challengesService.getTodayUtcString();
    if (challenge.challengeDate !== today) {
      throw new ConflictException('CHALLENGE_CLOSED: Submissions for this challenge are closed');
    }

    const objectKey = `crew-${groupId}/${dto.challengeId}/${Date.now()}-${crypto.randomBytes(6).toString('hex')}.jpg`;
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 mins

    const intent = await this.uploadIntentModel.create<UploadIntent>({
      userId,
      groupId,
      challengeId: dto.challengeId,
      objectKey,
      status: 'PENDING',
      expiresAt,
    } as any);

    let signedUploadUrl = `/api/v1/upload?objectKey=${encodeURIComponent(objectKey)}&intentId=${intent.id}`;
    if (this.r2Service.isR2Configured()) {
      try {
        const presigned = await this.r2Service.getPresignedUploadUrl(
          objectKey,
          dto.mimeType || 'image/jpeg',
          15 * 60,
        );
        signedUploadUrl = presigned.uploadUrl;
      } catch (err) {
        // Fallback to local server upload route
      }
    }

    return {
      statusCode: 201,
      uploadId: intent.id,
      objectKey,
      uploadUrl: signedUploadUrl,
      signedUploadUrl,
      expiresAt,
    };
  }

  async saveUploadedFile(
    fileBuffer: Buffer,
    objectKey: string,
    intentId?: string,
  ): Promise<{ objectKey: string; imageUrl: string; byteSize: number }> {
    let resultUrl = '';
    let resultObjectKey = objectKey;
    let byteSize = fileBuffer.length;

    if (this.r2Service.isR2Configured()) {
      const uploadResult = await this.r2Service.uploadBuffer(
        fileBuffer,
        objectKey || 'mobile-photo.jpg',
        'image/jpeg',
        'posts',
      );
      resultUrl = uploadResult.url;
      resultObjectKey = uploadResult.objectKey;
      byteSize = uploadResult.byteSize;
    } else {
      const stored = await this.storageService.saveBuffer(
        fileBuffer,
        objectKey || `upload-${Date.now()}.jpg`,
        'image/jpeg',
        { subfolder: 'posts' },
      );
      resultUrl = stored.url;
      resultObjectKey = objectKey || stored.fileName;
      byteSize = stored.byteSize;
    }

    if (intentId) {
      const intent = await this.uploadIntentModel.findByPk(intentId);
      if (intent) {
        intent.status = 'CONSUMED';
        intent.imageUrl = resultUrl;
        await intent.save();
      }
    } else if (resultObjectKey) {
      const intent = await this.uploadIntentModel.findOne({
        where: { objectKey: resultObjectKey },
      });
      if (intent) {
        intent.status = 'CONSUMED';
        intent.imageUrl = resultUrl;
        await intent.save();
      }
    }

    return {
      objectKey: resultObjectKey,
      imageUrl: resultUrl,
      byteSize,
    };
  }

  async createPostWithFile(
    groupId: string,
    userId: string,
    file: Express.Multer.File | undefined,
    dto: {
      uploadId?: string;
      challengeId: string;
      caption?: string;
      imageUrl?: string;
      objectKey?: string;
      byteSize?: number;
      idempotencyKey?: string;
      replace?: boolean | string;
      base64?: string;
    },
  ) {
    let resolvedImageUrl = dto.imageUrl;
    let resolvedObjectKey = dto.objectKey;
    let resolvedByteSize = dto.byteSize;

    // 1. Nếu có file upload trực tiếp trong request (Multipart)
    if (file && file.buffer) {
      if (this.r2Service.isR2Configured()) {
        const uploadResult = await this.r2Service.uploadBuffer(
          file.buffer,
          file.originalname || `post-${Date.now()}.jpg`,
          file.mimetype || 'image/jpeg',
          `crew-${groupId}`,
        );
        resolvedImageUrl = uploadResult.url;
        resolvedObjectKey = uploadResult.objectKey;
        resolvedByteSize = uploadResult.byteSize;
      } else {
        const stored = await this.storageService.saveFile(file, {
          uploaderId: userId,
          subfolder: `crew-${groupId}`,
        });
        resolvedImageUrl = stored.url;
        resolvedObjectKey = stored.fileName;
        resolvedByteSize = stored.byteSize;
      }
    } else if (dto.base64) {
      // 2. Nếu gửi chuỗi base64
      const base64Clean = dto.base64.replace(/^data:image\/\w+;base64,/, '');
      const buffer = Buffer.from(base64Clean, 'base64');
      if (this.r2Service.isR2Configured()) {
        const uploadResult = await this.r2Service.uploadBuffer(
          buffer,
          `mobile-${Date.now()}.jpg`,
          'image/jpeg',
          `crew-${groupId}`,
        );
        resolvedImageUrl = uploadResult.url;
        resolvedObjectKey = uploadResult.objectKey;
        resolvedByteSize = uploadResult.byteSize;
      } else {
        const stored = await this.storageService.saveBuffer(
          buffer,
          `mobile-${Date.now()}.jpg`,
          'image/jpeg',
          {
            uploaderId: userId,
            subfolder: `crew-${groupId}`,
          },
        );
        resolvedImageUrl = stored.url;
        resolvedObjectKey = stored.fileName;
        resolvedByteSize = stored.byteSize;
      }
    }

    const isReplace = String(dto.replace) === 'true';

    return this.createPost(groupId, userId, {
      ...dto,
      imageUrl: resolvedImageUrl,
      objectKey: resolvedObjectKey,
      byteSize: resolvedByteSize,
      replace: isReplace,
    });
  }

  async createPost(
    groupId: string,
    userId: string,
    dto: {
      uploadId?: string;
      challengeId: string;
      caption?: string;
      imageUrl?: string;
      objectKey?: string;
      byteSize?: number;
      idempotencyKey?: string;
      replace?: boolean;
    },
  ) {
    await this.groupsService.checkMembership(groupId, userId);

    const challenge = await this.challengesService.findById(dto.challengeId);
    if (!challenge) {
      throw new NotFoundException('Challenge not found');
    }

    const today = this.challengesService.getTodayUtcString();
    if (challenge.challengeDate !== today) {
      throw new ConflictException('CHALLENGE_CLOSED: Submissions for this challenge are closed');
    }

    // Check existing post for this challenge by this author
    const existingPost = await this.postModel.findOne({
      where: {
        groupId,
        authorId: userId,
        challengeId: dto.challengeId,
      },
      include: [PostImage],
    });

    const caption = dto.caption ? dto.caption.trim().slice(0, 160) : undefined;
    let effectiveObjectKey = dto.objectKey || `post-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    let effectiveImageUrl = dto.imageUrl;

    // 1. Nếu chưa có link ảnh trực tiếp, tìm trong upload_intents theo objectKey
    if (!effectiveImageUrl && effectiveObjectKey) {
      const intent = await this.uploadIntentModel.findOne({
        where: { objectKey: effectiveObjectKey },
      });
      if (intent && intent.imageUrl) {
        effectiveImageUrl = intent.imageUrl;
      }
    }

    // 2. Nếu vẫn chưa có link mà R2 đã cấu hình, tạo public link từ objectKey
    if (!effectiveImageUrl && this.r2Service.isR2Configured() && effectiveObjectKey) {
      effectiveImageUrl = this.r2Service.getPublicUrl(effectiveObjectKey);
    }

    // 3. Fallback
    if (!effectiveImageUrl) {
      effectiveImageUrl = `/uploads/sample-post-${Date.now()}.jpg`;
    }

    if (existingPost) {
      if (!dto.replace) {
        throw new ConflictException(
          'You have already submitted a photo for this challenge. Use replace option to update.',
        );
      }

      existingPost.caption = caption;
      existingPost.changed('updatedAt', true);
      await existingPost.save();

      if (existingPost.image) {
        existingPost.image.imageUrl = effectiveImageUrl;
        existingPost.image.objectKey = effectiveObjectKey;
        if (dto.byteSize) existingPost.image.byteSize = dto.byteSize;
        await existingPost.image.save();
      } else {
        await this.postImageModel.create<PostImage>({
          postId: existingPost.id,
          uploaderId: userId,
          objectKey: effectiveObjectKey,
          imageUrl: effectiveImageUrl,
          mimeType: 'image/jpeg',
          byteSize: dto.byteSize || 1024,
        } as any);
      }

      if (dto.uploadId) {
        await this.uploadIntentModel.update(
          { status: 'CONSUMED' },
          { where: { id: dto.uploadId } },
        );
      }

      return {
        statusCode: 200,
        id: existingPost.id,
        groupId: existingPost.groupId,
        authorId: existingPost.authorId,
        challengeId: existingPost.challengeId,
        caption: existingPost.caption,
        imageUrl: effectiveImageUrl,
        createdAt: existingPost.createdAt,
        updatedAt: existingPost.updatedAt,
      };
    }

    const post = await this.postModel.create<Post>({
      groupId,
      authorId: userId,
      challengeId: dto.challengeId,
      caption,
    } as any);

    await this.postImageModel.create<PostImage>({
      postId: post.id,
      uploaderId: userId,
      objectKey: effectiveObjectKey,
      imageUrl: effectiveImageUrl,
      mimeType: 'image/jpeg',
      byteSize: dto.byteSize || 1024,
    } as any);

    if (dto.uploadId) {
      await this.uploadIntentModel.update(
        { status: 'CONSUMED' },
        { where: { id: dto.uploadId } },
      );
    }

    return {
      statusCode: 201,
      id: post.id,
      groupId: post.groupId,
      authorId: post.authorId,
      challengeId: post.challengeId,
      caption: post.caption,
      imageUrl: effectiveImageUrl,
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
    };
  }

  async getTimeline(
    groupId: string,
    userId: string,
    query: {
      cursor?: string;
      limit?: number;
      challengeId?: string;
      date?: string;
    },
  ) {
    await this.groupsService.checkMembership(groupId, userId);

    const limit = Math.min(Math.max(Number(query.limit) || 20, 1), 20);
    const whereClause: any = { groupId };

    if (query.challengeId) {
      whereClause.challengeId = query.challengeId;
    }

    const challengeInclude: any = {
      model: DailyChallenge,
      attributes: ['id', 'challengeDate', 'prompt'],
    };
    if (query.date && /^\d{4}-\d{2}-\d{2}$/.test(query.date)) {
      challengeInclude.where = { challengeDate: query.date };
      challengeInclude.required = true;
    }

    const posts = await this.postModel.findAll({
      where: whereClause,
      include: [
        { model: User, attributes: ['id', 'displayName'] },
        challengeInclude,
        { model: PostImage },
        { model: PostReaction },
      ],
      order: [['created_at', 'DESC'], ['id', 'DESC']],
      limit: limit + 1,
    });

    const hasNext = posts.length > limit;
    const items = hasNext ? posts.slice(0, limit) : posts;
    const nextCursor = hasNext ? items[items.length - 1].id : null;

    return {
      statusCode: 200,
      items: items.map((p) => {
        const reactions = p.reactions || [];
        const hasReacted = reactions.some((r) => r.userId === userId);
        return {
          id: p.id,
          groupId: p.groupId,
          author: {
            id: p.author?.id,
            displayName: p.author?.displayName || 'Unknown',
          },
          challengeId: p.challengeId,
          challengeDate: p.challenge?.challengeDate,
          challengePrompt: p.challenge?.prompt,
          caption: p.caption,
          imageUrl: p.image?.imageUrl || '',
          reactionCount: reactions.length,
          hasReacted,
          createdAt: p.createdAt,
        };
      }),
      nextCursor,
    };
  }

  async getImageUrl(postId: string, userId: string) {
    const post = await this.postModel.findByPk(postId, {
      include: [PostImage],
    });
    if (!post) {
      throw new NotFoundException('Post not found');
    }

    await this.groupsService.checkMembership(post.groupId, userId);

    return {
      statusCode: 200,
      signedUrl: post.image?.imageUrl || '',
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    };
  }

  async addReaction(groupId: string, postId: string, userId: string) {
    await this.groupsService.checkMembership(groupId, userId);

    const post = await this.postModel.findByPk(postId);
    if (!post || post.groupId !== groupId) {
      throw new NotFoundException('Post not found');
    }

    const existing = await this.reactionModel.findOne({
      where: { postId, userId },
    });

    if (!existing) {
      await this.reactionModel.create<PostReaction>({
        postId,
        userId,
        reactionType: 'HEART',
      } as any);
    }

    const count = await this.reactionModel.count({ where: { postId } });
    return {
      statusCode: 200,
      reactionCount: count,
      hasReacted: true,
    };
  }

  async removeReaction(groupId: string, postId: string, userId: string) {
    await this.groupsService.checkMembership(groupId, userId);

    const post = await this.postModel.findByPk(postId);
    if (!post || post.groupId !== groupId) {
      throw new NotFoundException('Post not found');
    }

    await this.reactionModel.destroy({
      where: { postId, userId },
    });

    const count = await this.reactionModel.count({ where: { postId } });
    return {
      statusCode: 200,
      reactionCount: count,
      hasReacted: false,
    };
  }
}
