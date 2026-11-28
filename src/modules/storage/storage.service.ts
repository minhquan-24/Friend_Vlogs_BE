import 'multer';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { StoredFile } from './model/stored-file.model';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class StorageService {
  private readonly baseUploadDir = path.join(process.cwd(), 'uploads');

  constructor(
    @InjectModel(StoredFile)
    private readonly storedFileModel: typeof StoredFile,
  ) {
    this.ensureDirectory(this.baseUploadDir);
  }

  private ensureDirectory(dirPath: string): void {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
  }

  /**
   * Lưu 1 file từ Multer vào thư mục uploads trên server và ghi metadata vào DB
   */
  async saveFile(
    file: Express.Multer.File,
    options?: {
      uploaderId?: string;
      subfolder?: string;
      width?: number;
      height?: number;
    },
  ): Promise<StoredFile> {
    if (!file || !file.buffer) {
      throw new BadRequestException('File buffer is empty or missing');
    }

    return this.saveBuffer(
      file.buffer,
      file.originalname || `upload-${Date.now()}`,
      file.mimetype || 'application/octet-stream',
      options,
    );
  }

  /**
   * Lưu Buffer nhị phân vào thư mục uploads trên server và ghi metadata vào DB
   */
  async saveBuffer(
    buffer: Buffer,
    originalName: string,
    mimeType: string,
    options?: {
      uploaderId?: string;
      subfolder?: string;
      width?: number;
      height?: number;
    },
  ): Promise<StoredFile> {
    const rawSubfolder = options?.subfolder || 'images';
    const subfolder = rawSubfolder.replace(/[^a-zA-Z0-9_\-\/]/g, '');
    const targetDir = path.join(this.baseUploadDir, subfolder);
    this.ensureDirectory(targetDir);

    // Lấy extension an toàn từ originalName hoặc mimeType
    const ext = path.extname(originalName) || this.getExtensionFromMime(mimeType);
    const sanitizedExt = ext.startsWith('.') ? ext : `.${ext}`;
    const uniqueName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${sanitizedExt}`;
    const fullDiskPath = path.join(targetDir, uniqueName);

    // Ghi file vật lý lên đĩa server
    await fs.promises.writeFile(fullDiskPath, buffer);

    // Tính checksum MD5 để kiểm tra tính toàn vẹn
    const checksum = crypto.createHash('md5').update(buffer).digest('hex');

    // Tạo URL truy cập (phục vụ qua /uploads static route)
    const relativeWebPath = `/uploads/${subfolder}/${uniqueName}`.replace(/\\/g, '/');

    // Lưu metadata vào DB
    const record = await this.storedFileModel.create({
      originalName,
      fileName: uniqueName,
      filePath: fullDiskPath,
      url: relativeWebPath,
      mimeType,
      byteSize: buffer.length,
      checksum,
      folder: subfolder,
      uploaderId: options?.uploaderId,
      width: options?.width,
      height: options?.height,
    } as any);

    return record;
  }

  /**
   * Lấy thông tin metadata của file theo ID
   */
  async getFileById(id: string): Promise<StoredFile> {
    const fileRecord = await this.storedFileModel.findByPk(id, {
      include: ['uploader'],
    });

    if (!fileRecord) {
      throw new NotFoundException(`File with ID ${id} not found`);
    }

    return fileRecord;
  }

  /**
   * Lấy danh sách metadata của các file đã lưu
   */
  async listFiles(query?: {
    uploaderId?: string;
    folder?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ items: StoredFile[]; total: number }> {
    const where: any = {};
    if (query?.uploaderId) where.uploaderId = query.uploaderId;
    if (query?.folder) where.folder = query.folder;

    const limit = query?.limit ? Math.min(Number(query.limit), 100) : 20;
    const offset = query?.offset ? Number(query.offset) : 0;

    const { rows, count } = await this.storedFileModel.findAndCountAll({
      where,
      limit,
      offset,
      order: [['created_at', 'DESC']],
    });

    return { items: rows, total: count };
  }

  /**
   * Xóa file khỏi đĩa server và xóa metadata trong DB
   */
  async deleteFile(id: string, uploaderId?: string): Promise<{ success: boolean; message: string }> {
    const fileRecord = await this.getFileById(id);

    if (uploaderId && fileRecord.uploaderId && fileRecord.uploaderId !== uploaderId) {
      throw new BadRequestException('You do not have permission to delete this file');
    }

    // Xóa file vật lý trên đĩa nếu tồn tại
    if (fs.existsSync(fileRecord.filePath)) {
      try {
        await fs.promises.unlink(fileRecord.filePath);
      } catch (err) {
        console.warn(`Could not delete physical file ${fileRecord.filePath}:`, err.message);
      }
    }

    await fileRecord.destroy();
    return { success: true, message: 'File deleted successfully' };
  }

  private getExtensionFromMime(mime: string): string {
    const map: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/gif': '.gif',
      'image/webp': '.webp',
      'image/svg+xml': '.svg',
      'application/pdf': '.pdf',
    };
    return map[mime] || '.bin';
  }
}
