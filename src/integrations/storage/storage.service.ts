import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'crypto';
import { existsSync, mkdirSync, unlinkSync, writeFileSync } from 'fs';
import { extname, join } from 'path';
import { v4 as uuidv4 } from 'uuid';
import { StorageProvider } from '../../database/schemas';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
  'image/svg+xml',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export interface PresignedUploadResult {
  provider: StorageProvider;
  uploadUrl: string;
  key: string;
  publicUrl: string;
  bucket: string;
  expiresInSeconds: number;
  uploadParams?: Record<string, string>;
}

export interface UploadedFileResult {
  provider: StorageProvider;
  bucketOrFolder: string;
  key: string;
  fileName: string;
  url: string;
}

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly s3Client?: S3Client;
  private readonly bucket: string;
  private readonly region: string;
  private readonly storageProvider: 'S3' | 'CLOUDINARY';
  private readonly cloudinaryCloudName?: string;
  private readonly cloudinaryApiKey?: string;
  private readonly cloudinaryApiSecret?: string;

  constructor(private readonly configService: ConfigService) {
    this.storageProvider = this.configService.get<'S3' | 'CLOUDINARY'>(
      'integrations.storageProvider',
      'S3',
    );
    this.region = this.configService.get<string>('integrations.awsRegion', 'ap-south-1');
    this.bucket = this.configService.get<string>('integrations.awsS3Bucket', 'malla-ndt-media');
    this.cloudinaryCloudName = this.configService.get<string>('integrations.cloudinaryCloudName');
    this.cloudinaryApiKey = this.configService.get<string>('integrations.cloudinaryApiKey');
    this.cloudinaryApiSecret = this.configService.get<string>('integrations.cloudinaryApiSecret');

    const accessKeyId = this.configService.get<string>('integrations.awsAccessKeyId');
    const secretAccessKey = this.configService.get<string>('integrations.awsSecretAccessKey');

    if (accessKeyId && secretAccessKey) {
      this.s3Client = new S3Client({
        region: this.region,
        credentials: { accessKeyId, secretAccessKey },
      });
    }

    if (this.isCloudinaryActive()) {
      this.logger.log(`Cloudinary storage enabled (cloud: ${this.cloudinaryCloudName})`);
    }
  }

  isCloudinaryActive(): boolean {
    return (
      this.storageProvider === 'CLOUDINARY' &&
      Boolean(this.cloudinaryCloudName && this.cloudinaryApiKey && this.cloudinaryApiSecret)
    );
  }

  buildCloudinarySignature(params: Record<string, string>): string {
    if (!this.cloudinaryApiSecret) {
      throw new InternalServerErrorException('Cloudinary API secret is not configured');
    }
    const serialized = Object.keys(params)
      .sort()
      .map((key) => `${key}=${params[key]}`)
      .join('&');
    return createHash('sha1').update(`${serialized}${this.cloudinaryApiSecret}`).digest('hex');
  }

  validateFileMetadata(mimeType: string, sizeBytes: number): void {
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      throw new BadRequestException({
        message: `Unsupported file type: ${mimeType}`,
        errorCode: 'UNSUPPORTED_FILE_TYPE',
      });
    }
    if (sizeBytes <= 0 || sizeBytes > MAX_FILE_SIZE_BYTES) {
      throw new BadRequestException({
        message: `File size must be between 1 byte and ${MAX_FILE_SIZE_BYTES / (1024 * 1024)} MB`,
        errorCode: 'INVALID_FILE_SIZE',
      });
    }
  }

  async uploadFile(
    folder: string,
    originalName: string,
    mimeType: string,
    sizeBytes: number,
    buffer: Buffer,
  ): Promise<UploadedFileResult> {
    this.validateFileMetadata(mimeType, sizeBytes);

    if (this.isCloudinaryActive()) {
      return this.uploadToCloudinary(folder, originalName, mimeType, buffer);
    }

    const safeExt = this.extractSafeExtension(originalName);
    const fileName = `${uuidv4()}${safeExt ? `.${safeExt}` : ''}`;
    const key = `${folder.toLowerCase()}/${fileName}`;

    if (this.s3Client) {
      await this.s3Client.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: key,
          Body: buffer,
          ContentType: mimeType,
          ContentLength: sizeBytes,
        }),
      );
      return {
        provider: StorageProvider.S3,
        bucketOrFolder: this.bucket,
        key,
        fileName,
        url: `https://${this.bucket}.s3.${this.region}.amazonaws.com/${key}`,
      };
    }

    const uploadDir = join(process.cwd(), 'uploads', folder.toLowerCase());
    mkdirSync(uploadDir, { recursive: true });
    writeFileSync(join(uploadDir, fileName), buffer);

    return {
      provider: StorageProvider.S3,
      bucketOrFolder: 'local-uploads',
      key,
      fileName,
      url: `/uploads/${key}`,
    };
  }

  async createPresignedUpload(
    folder: string,
    originalName: string,
    mimeType: string,
    sizeBytes: number,
  ): Promise<PresignedUploadResult> {
    this.validateFileMetadata(mimeType, sizeBytes);

    const safeExt = this.extractSafeExtension(originalName) || 'bin';
    const expiresInSeconds = 300;

    if (this.isCloudinaryActive() && this.cloudinaryCloudName && this.cloudinaryApiKey) {
      const cloudinaryFolder = `malla-ndt/${folder.toLowerCase()}`;
      const publicId = uuidv4();
      const timestamp = String(Math.floor(Date.now() / 1000));
      const signature = this.buildCloudinarySignature({
        folder: cloudinaryFolder,
        public_id: publicId,
        timestamp,
      });
      const key = `${cloudinaryFolder}/${publicId}`;
      const resourceType = mimeType.startsWith('image/') ? 'image' : 'raw';

      return {
        provider: StorageProvider.CLOUDINARY,
        uploadUrl: `https://api.cloudinary.com/v1_1/${this.cloudinaryCloudName}/auto/upload`,
        key,
        publicUrl: `https://res.cloudinary.com/${this.cloudinaryCloudName}/${resourceType}/upload/${key}`,
        bucket: this.cloudinaryCloudName,
        expiresInSeconds,
        uploadParams: {
          api_key: this.cloudinaryApiKey,
          folder: cloudinaryFolder,
          public_id: publicId,
          timestamp,
          signature,
        },
      };
    }

    const key = `${folder.toLowerCase()}/${new Date().getFullYear()}/${uuidv4()}.${safeExt}`;
    const publicUrl = `https://${this.bucket}.s3.${this.region}.amazonaws.com/${key}`;

    if (!this.s3Client) {
      return {
        provider: StorageProvider.S3,
        uploadUrl: `https://presigned-placeholder.local/${key}`,
        key,
        publicUrl,
        bucket: this.bucket,
        expiresInSeconds,
      };
    }

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ContentType: mimeType,
      ContentLength: sizeBytes,
    });
    const uploadUrl = await getSignedUrl(this.s3Client, command, { expiresIn: expiresInSeconds });

    return {
      provider: StorageProvider.S3,
      uploadUrl,
      key,
      publicUrl,
      bucket: this.bucket,
      expiresInSeconds,
    };
  }

  async createPresignedDownload(
    key: string,
    expiresInSeconds = 300,
    storageProvider?: StorageProvider,
    existingUrl?: string,
  ): Promise<string> {
    if (storageProvider === StorageProvider.CLOUDINARY && existingUrl) {
      return existingUrl;
    }
    if (!this.s3Client) {
      return existingUrl ?? `https://presigned-download-placeholder.local/${key}`;
    }
    const command = new GetObjectCommand({ Bucket: this.bucket, Key: key });
    return getSignedUrl(this.s3Client, command, { expiresIn: expiresInSeconds });
  }

  async deleteFile(
    key: string,
    storageProvider?: StorageProvider,
    mimeType?: string,
    bucketOrFolder?: string,
  ): Promise<void> {
    try {
      if (storageProvider === StorageProvider.CLOUDINARY && this.isCloudinaryActive()) {
        const resourceType = mimeType?.startsWith('image/') ? 'image' : 'raw';
        const timestamp = String(Math.floor(Date.now() / 1000));
        const signature = this.buildCloudinarySignature({ public_id: key, timestamp });
        const formData = new FormData();
        formData.append('public_id', key);
        formData.append('timestamp', timestamp);
        formData.append('api_key', this.cloudinaryApiKey!);
        formData.append('signature', signature);

        await fetch(
          `https://api.cloudinary.com/v1_1/${this.cloudinaryCloudName}/${resourceType}/destroy`,
          { method: 'POST', body: formData },
        );
        return;
      }

      if (this.s3Client && bucketOrFolder !== 'local-uploads') {
        await this.s3Client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
        return;
      }

      if (bucketOrFolder === 'local-uploads') {
        const localPath = join(process.cwd(), 'uploads', key);
        if (existsSync(localPath)) {
          unlinkSync(localPath);
        }
      }
    } catch (err) {
      this.logger.warn(`Could not delete remote/local object for key ${key}: ${String(err)}`);
    }
  }

  private async uploadToCloudinary(
    folder: string,
    originalName: string,
    mimeType: string,
    buffer: Buffer,
  ): Promise<UploadedFileResult> {
    if (!this.cloudinaryCloudName || !this.cloudinaryApiKey || !this.cloudinaryApiSecret) {
      throw new InternalServerErrorException('Cloudinary credentials are incomplete');
    }

    const cloudinaryFolder = `malla-ndt/${folder.toLowerCase()}`;
    const publicId = uuidv4();
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = this.buildCloudinarySignature({
      folder: cloudinaryFolder,
      public_id: publicId,
      timestamp,
    });

    const formData = new FormData();
    formData.append('file', new Blob([new Uint8Array(buffer)], { type: mimeType }), originalName);
    formData.append('api_key', this.cloudinaryApiKey);
    formData.append('timestamp', timestamp);
    formData.append('folder', cloudinaryFolder);
    formData.append('public_id', publicId);
    formData.append('signature', signature);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${this.cloudinaryCloudName}/auto/upload`,
      {
        method: 'POST',
        body: formData,
      },
    );

    const payload = (await response.json()) as {
      secure_url?: string;
      public_id?: string;
      format?: string;
      error?: { message?: string };
    };

    if (!response.ok || !payload.secure_url || !payload.public_id) {
      const reason = payload.error?.message ?? `HTTP ${response.status}`;
      this.logger.error(`Cloudinary upload failed: ${reason}`);
      throw new BadRequestException({
        message: `Cloudinary upload failed: ${reason}`,
        errorCode: 'CLOUDINARY_UPLOAD_FAILED',
      });
    }

    const safeExt = payload.format || this.extractSafeExtension(originalName);
    return {
      provider: StorageProvider.CLOUDINARY,
      bucketOrFolder: this.cloudinaryCloudName,
      key: payload.public_id,
      fileName: `${publicId}${safeExt ? `.${safeExt}` : ''}`,
      url: payload.secure_url,
    };
  }

  private extractSafeExtension(originalName: string): string {
    const ext = extname(originalName)
      .replace(/^\./, '')
      .replace(/[^a-zA-Z0-9]/g, '');
    return ext;
  }
}
