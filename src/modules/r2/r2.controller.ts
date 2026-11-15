import 'multer';
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { R2Service } from './r2.service';
import { AuthGuard } from '../common/auth.guard';

@Controller('r2')
export class R2Controller {
  constructor(private readonly r2Service: R2Service) {}

  @Post('upload')
  @UseGuards(AuthGuard)
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @Body()
    body: {
      base64?: string;
      filename?: string;
      mimeType?: string;
      folder?: string;
    },
    @Query('folder') queryFolder?: string,
  ) {
    const targetFolder = queryFolder || body?.folder || 'posts';

    // 1. Nếu upload qua multipart/form-data
    if (file && file.buffer) {
      const result = await this.r2Service.uploadBuffer(
        file.buffer,
        file.originalname,
        file.mimetype,
        targetFolder,
      );
      return {
        statusCode: 201,
        message: 'Upload to R2 successful',
        data: result,
      };
    }

    // 2. Nếu upload qua base64 từ camera di động
    if (body?.base64) {
      const base64Clean = body.base64.replace(/^data:image\/\w+;base64,/, '');
      const buffer = Buffer.from(base64Clean, 'base64');
      const filename = body.filename || `photo-${Date.now()}.jpg`;
      const mimeType = body.mimeType || 'image/jpeg';

      const result = await this.r2Service.uploadBuffer(
        buffer,
        filename,
        mimeType,
        targetFolder,
      );
      return {
        statusCode: 201,
        message: 'Upload to R2 successful',
        data: result,
      };
    }

    throw new BadRequestException('No file or base64 data provided');
  }

  @Post('presigned-url')
  @UseGuards(AuthGuard)
  async getPresignedUploadUrl(
    @Body()
    body: {
      filename?: string;
      mimeType?: string;
      folder?: string;
    },
  ) {
    const folder = body?.folder || 'posts';
    const originalName = body?.filename || 'camera-capture.jpg';
    const mimeType = body?.mimeType || 'image/jpeg';

    const objectKey = this.r2Service.generateObjectKey(originalName, folder);
    const presigned = await this.r2Service.getPresignedUploadUrl(objectKey, mimeType);

    return {
      statusCode: 200,
      message: 'Presigned upload URL generated',
      data: presigned,
    };
  }

  @Delete()
  @UseGuards(AuthGuard)
  async deleteFile(@Body() body: { url?: string; objectKey?: string }) {
    const target = body.url || body.objectKey;
    if (!target) {
      throw new BadRequestException('url or objectKey is required');
    }

    const deleted = await this.r2Service.deleteFile(target);
    return {
      statusCode: 200,
      message: deleted ? 'File deleted from R2' : 'File could not be deleted',
      deleted,
    };
  }
}
