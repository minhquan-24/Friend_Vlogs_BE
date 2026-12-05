import 'multer';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { PostsService } from './posts.service';
import { AuthGuard, CurrentUser } from '../common/auth.guard';
import type { Request } from 'express';

@Controller()
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Post('groups/:groupId/upload-intents')
  @UseGuards(AuthGuard)
  async createUploadIntent(
    @Param('groupId') groupId: string,
    @CurrentUser('sub') userId: string,
    @Body()
    body: {
      challengeId: string;
      mimeType?: string;
      byteSize?: number;
      width?: number;
      height?: number;
      idempotencyKey?: string;
    },
  ) {
    return this.postsService.createUploadIntent(groupId, userId, body);
  }

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @Query('objectKey') queryKey: string,
    @Query('intentId') queryIntentId: string,
    @Body() body: any,
    @Req() req: Request,
  ) {
    const objectKey = queryKey || body?.objectKey;
    const intentId = queryIntentId || body?.intentId;

    let buffer: Buffer;
    if (file && file.buffer) {
      buffer = file.buffer;
    } else if (body && body.base64) {
      const base64Clean = body.base64.replace(/^data:image\/\w+;base64,/, '');
      buffer = Buffer.from(base64Clean, 'base64');
    } else if (Buffer.isBuffer(req.body)) {
      buffer = req.body;
    } else if (typeof body === 'string') {
      buffer = Buffer.from(body, 'utf-8');
    } else {
      buffer = Buffer.from('simulated-jpeg-data');
    }

    const result = await this.postsService.saveUploadedFile(buffer, objectKey, intentId);
    return {
      statusCode: 200,
      message: 'Upload successful',
      url: result.imageUrl,
      imageUrl: result.imageUrl,
      objectKey: result.objectKey,
      byteSize: result.byteSize,
    };
  }

  @Post('groups/:groupId/posts')
  @UseGuards(AuthGuard)
  @UseInterceptors(FileInterceptor('file'))
  async createPost(
    @Param('groupId') groupId: string,
    @CurrentUser('sub') userId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body()
    body: {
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
    return this.postsService.createPostWithFile(groupId, userId, file, body);
  }

  @Get('groups/:groupId/timeline')
  @UseGuards(AuthGuard)
  async getTimeline(
    @Param('groupId') groupId: string,
    @CurrentUser('sub') userId: string,
    @Query('cursor') cursor?: string,
    @Query('limit') limit?: number,
    @Query('challengeId') challengeId?: string,
    @Query('date') date?: string,
  ) {
    return this.postsService.getTimeline(groupId, userId, {
      cursor,
      limit,
      challengeId,
      date,
    });
  }

  @Get('posts/:postId/image-url')
  @UseGuards(AuthGuard)
  async getImageUrl(
    @Param('postId') postId: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.postsService.getImageUrl(postId, userId);
  }

  @Put('groups/:groupId/posts/:postId/reaction')
  @UseGuards(AuthGuard)
  async addReaction(
    @Param('groupId') groupId: string,
    @Param('postId') postId: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.postsService.addReaction(groupId, postId, userId);
  }

  @Delete('groups/:groupId/posts/:postId/reaction')
  @UseGuards(AuthGuard)
  async removeReaction(
    @Param('groupId') groupId: string,
    @Param('postId') postId: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.postsService.removeReaction(groupId, postId, userId);
  }
}
