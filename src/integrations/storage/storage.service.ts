import { PutObjectCommand, GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v4 as uuidv4 } from 'uuid';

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
  uploadUrl: string;
  key: string;
  publicUrl: string;
  bucket: string;
  expiresInSeconds: number;
}

@Injectable()
export class StorageService {
  private readonly s3Client?: S3Client;
  private readonly bucket: string;
  private readonly region: string;

  constructor(private readonly configService: ConfigService) {
    this.region = this.configService.get<string>('integrations.awsRegion', 'ap-south-1');
    this.bucket = this.configService.get<string>('integrations.awsS3Bucket', 'malla-ndt-media');
    const accessKeyId = this.configService.get<string>('integrations.awsAccessKeyId');
    const secretAccessKey = this.configService.get<string>('integrations.awsSecretAccessKey');

    if (accessKeyId && secretAccessKey) {
      this.s3Client = new S3Client({
        region: this.region,
        credentials: { accessKeyId, secretAccessKey },
      });
    }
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

  async createPresignedUpload(
    folder: string,
    originalName: string,
    mimeType: string,
    sizeBytes: number,
  ): Promise<PresignedUploadResult> {
    this.validateFileMetadata(mimeType, sizeBytes);

    const safeExt = originalName.includes('.')
      ? (originalName
          .split('.')
          .pop()
          ?.replace(/[^a-zA-Z0-9]/g, '') ?? 'bin')
      : 'bin';
    const key = `${folder.toLowerCase()}/${new Date().getFullYear()}/${uuidv4()}.${safeExt}`;
    const expiresInSeconds = 300;
    const publicUrl = `https://${this.bucket}.s3.${this.region}.amazonaws.com/${key}`;

    if (!this.s3Client) {
      return {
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
      uploadUrl,
      key,
      publicUrl,
      bucket: this.bucket,
      expiresInSeconds,
    };
  }

  async createPresignedDownload(key: string, expiresInSeconds = 300): Promise<string> {
    if (!this.s3Client) {
      return `https://presigned-download-placeholder.local/${key}`;
    }
    const command = new GetObjectCommand({ Bucket: this.bucket, Key: key });
    return getSignedUrl(this.s3Client, command, { expiresIn: expiresInSeconds });
  }
}
