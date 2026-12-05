import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import * as crypto from 'crypto';
import * as path from 'path';

export interface R2UploadResult {
  url: string;
  objectKey: string;
  byteSize: number;
}

@Injectable()
export class R2Service {
  private readonly logger = new Logger(R2Service.name);
  private readonly s3Client: S3Client | null = null;
  private readonly bucketName: string;
  private readonly publicUrl: string;
  private readonly isConfigured: boolean;

  private isValidConfigValue(value?: string): boolean {
    const trimmed = (value || '').trim();
    if (!trimmed) return false;
    return !/^your_/i.test(trimmed);
  }

  constructor(private readonly configService: ConfigService) {
    const accountId = this.configService.get<string>('R2_ACCOUNT_ID')?.trim();
    const accessKeyId = this.configService.get<string>('R2_ACCESS_KEY_ID')?.trim();
    const secretAccessKey = this.configService.get<string>('R2_SECRET_ACCESS_KEY')?.trim();
    this.bucketName = (this.configService.get<string>('R2_BUCKET_NAME', '')).trim();
    this.publicUrl = (this.configService.get<string>('R2_PUBLIC_URL', '')).trim().replace(/\/+$/, '');

    if (
      this.isValidConfigValue(accountId) &&
      this.isValidConfigValue(accessKeyId) &&
      this.isValidConfigValue(secretAccessKey) &&
      this.isValidConfigValue(this.bucketName)
    ) {
      this.s3Client = new S3Client({
        region: 'auto',
        endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
        credentials: {
          accessKeyId: accessKeyId!,
          secretAccessKey: secretAccessKey!,
        },
      });
      this.isConfigured = true;
      this.logger.log(`Cloudflare R2 initialized with bucket: "${this.bucketName}"`);
    } else {
      this.isConfigured = false;
      this.logger.warn('Cloudflare R2 is not configured (using local storage fallback). Set valid R2_* environment variables to enable.');
    }
  }

  isR2Configured(): boolean {
    return this.isConfigured;
  }

  getPublicUrl(objectKey: string): string {
    if (!objectKey) return '';
    return this.publicUrl ? `${this.publicUrl}/${objectKey}` : objectKey;
  }

  private trimSlashes(value: string): string {
    return String(value || '').replace(/^\/+|\/+$/g, '');
  }

  generateObjectKey(originalName: string = 'image.jpg', folder: string = 'posts'): string {
    const safeFolder = this.trimSlashes(folder) || 'posts';
    const ext = path.extname(originalName || '') || '.jpg';
    const randomHex = crypto.randomBytes(8).toString('hex');
    const timestamp = Date.now();
    return `${safeFolder}/${timestamp}-${randomHex}${ext}`;
  }

  async uploadBuffer(
    buffer: Buffer,
    originalName: string = 'image.jpg',
    mimeType: string = 'image/jpeg',
    folder: string = 'posts',
  ): Promise<R2UploadResult> {
    if (!this.s3Client || !this.isConfigured) {
      throw new Error('Cloudflare R2 is not configured. Please check environment variables.');
    }

    const objectKey = this.generateObjectKey(originalName, folder);

    await this.s3Client.send(
      new PutObjectCommand({
        Bucket: this.bucketName,
        Key: objectKey,
        Body: buffer,
        ContentType: mimeType,
      }),
    );

    const url = this.publicUrl ? `${this.publicUrl}/${objectKey}` : objectKey;

    return {
      url,
      objectKey,
      byteSize: buffer.length,
    };
  }

  async getPresignedUploadUrl(
    objectKey: string,
    mimeType: string = 'image/jpeg',
    expiresInSeconds: number = 900, // 15 phút
  ): Promise<{ uploadUrl: string; objectKey: string; publicUrl: string }> {
    if (!this.s3Client || !this.isConfigured) {
      throw new Error('Cloudflare R2 is not configured.');
    }

    const command = new PutObjectCommand({
      Bucket: this.bucketName,
      Key: objectKey,
      ContentType: mimeType,
    });

    const uploadUrl = await getSignedUrl(this.s3Client, command, {
      expiresIn: expiresInSeconds,
    });

    const publicUrl = this.publicUrl ? `${this.publicUrl}/${objectKey}` : objectKey;

    return {
      uploadUrl,
      objectKey,
      publicUrl,
    };
  }

  async deleteFile(objectKeyOrUrl: string): Promise<boolean> {
    if (!this.s3Client || !this.isConfigured || !objectKeyOrUrl) {
      return false;
    }

    let key = objectKeyOrUrl;
    if (this.publicUrl && key.startsWith(this.publicUrl)) {
      key = key.replace(`${this.publicUrl}/`, '');
    }
    key = this.trimSlashes(key);

    try {
      await this.s3Client.send(
        new DeleteObjectCommand({
          Bucket: this.bucketName,
          Key: key,
        }),
      );
      return true;
    } catch (err) {
      this.logger.error(`Failed to delete object "${key}" from R2: ${err.message}`);
      return false;
    }
  }
}
