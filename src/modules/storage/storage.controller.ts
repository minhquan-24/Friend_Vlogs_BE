import 'multer';
import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  Query,
  UploadedFile,
  UploadedFiles,
  UseInterceptors,
  UseGuards,
  Res,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { StorageService } from './storage.service';
import { AuthGuard, CurrentUser } from '../common/auth.guard';
import type { Response } from 'express';
import * as fs from 'fs';

@Controller('storage')
export class StorageController {
  constructor(private readonly storageService: StorageService) {}

  /**
   * Upload 1 ảnh/file và lưu vào thư mục server + metadata DB
   */
  @Post('upload')
  @UseGuards(AuthGuard)
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser('sub') userId: string,
    @Query('folder') folder?: string,
  ) {
    if (!file) {
      throw new BadRequestException('No file provided in form field "file"');
    }

    const saved = await this.storageService.saveFile(file, {
      uploaderId: userId,
      subfolder: folder || 'images',
    });

    return {
      statusCode: 201,
      message: 'File uploaded and metadata stored successfully',
      data: saved,
    };
  }

  /**
   * Upload nhiều ảnh cùng lúc
   */
  @Post('upload-multiple')
  @UseGuards(AuthGuard)
  @UseInterceptors(FilesInterceptor('files', 10))
  async uploadMultipleFiles(
    @UploadedFiles() files: Express.Multer.File[],
    @CurrentUser('sub') userId: string,
    @Query('folder') folder?: string,
  ) {
    if (!files || files.length === 0) {
      throw new BadRequestException('No files provided in form field "files"');
    }

    const results = await Promise.all(
      files.map((file) =>
        this.storageService.saveFile(file, {
          uploaderId: userId,
          subfolder: folder || 'images',
        }),
      ),
    );

    return {
      statusCode: 201,
      message: `${results.length} files uploaded successfully`,
      data: results,
    };
  }

  /**
   * Lấy danh sách metadata của các file đã lưu
   */
  @Get('files')
  @UseGuards(AuthGuard)
  async listFiles(
    @CurrentUser('sub') userId: string,
    @Query('folder') folder?: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
    @Query('all') all?: string,
  ) {
    const filterUploaderId = all === 'true' ? undefined : userId;
    return this.storageService.listFiles({
      uploaderId: filterUploaderId,
      folder,
      limit,
      offset,
    });
  }

  /**
   * Lấy metadata chi tiết của 1 file theo ID
   */
  @Get('files/:id')
  async getFileMetadata(@Param('id') id: string) {
    const file = await this.storageService.getFileById(id);
    return {
      statusCode: 200,
      data: file,
    };
  }

  /**
   * Tải file trực tiếp từ server
   */
  @Get('files/:id/download')
  async downloadFile(@Param('id') id: string, @Res() res: Response) {
    const file = await this.storageService.getFileById(id);
    if (!fs.existsSync(file.filePath)) {
      throw new BadRequestException('File not found on disk');
    }
    return res.download(file.filePath, file.originalName);
  }

  /**
   * Xóa file khỏi disk và xóa metadata khỏi DB
   */
  @Delete('files/:id')
  @UseGuards(AuthGuard)
  async deleteFile(
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.storageService.deleteFile(id, userId);
  }
}
