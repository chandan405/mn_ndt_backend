import { registerAs } from '@nestjs/config';

export interface IntegrationsConfig {
  redisHost: string;
  redisPort: number;
  redisPassword?: string;
  redisEnabled: boolean;
  storageProvider: 'S3' | 'CLOUDINARY';
  awsRegion: string;
  awsS3Bucket: string;
  awsAccessKeyId?: string;
  awsSecretAccessKey?: string;
  cloudinaryCloudName?: string;
  cloudinaryApiKey?: string;
  cloudinaryApiSecret?: string;
  resendApiKey?: string;
  emailFrom: string;
  adminNotificationEmail: string;
}

export const integrationsConfig = registerAs('integrations', (): IntegrationsConfig => {
  const cloudinaryCloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim() || undefined;
  const cloudinaryApiKey = process.env.CLOUDINARY_API_KEY?.trim() || undefined;
  const cloudinaryApiSecret = process.env.CLOUDINARY_API_SECRET?.trim() || undefined;
  const hasCloudinaryCredentials = Boolean(
    cloudinaryCloudName && cloudinaryApiKey && cloudinaryApiSecret,
  );
  const explicitProvider = process.env.STORAGE_PROVIDER?.trim().toUpperCase();
  const storageProvider: 'S3' | 'CLOUDINARY' =
    explicitProvider === 'CLOUDINARY'
      ? 'CLOUDINARY'
      : explicitProvider === 'S3'
        ? 'S3'
        : hasCloudinaryCredentials
          ? 'CLOUDINARY'
          : 'S3';

  return {
    redisHost: process.env.REDIS_HOST ?? 'localhost',
    redisPort: Number(process.env.REDIS_PORT ?? 6379),
    redisPassword: process.env.REDIS_PASSWORD || undefined,
    redisEnabled: process.env.REDIS_ENABLED === 'true',
    storageProvider,
    awsRegion: process.env.AWS_REGION ?? 'ap-south-1',
    awsS3Bucket: process.env.AWS_S3_BUCKET ?? 'malla-ndt-media',
    awsAccessKeyId: process.env.AWS_ACCESS_KEY_ID || undefined,
    awsSecretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || undefined,
    cloudinaryCloudName,
    cloudinaryApiKey,
    cloudinaryApiSecret,
    resendApiKey: process.env.RESEND_API_KEY || undefined,
    emailFrom: process.env.EMAIL_FROM ?? 'Malla NDT <noreply@mallandt.example.com>',
    adminNotificationEmail: process.env.ADMIN_NOTIFICATION_EMAIL ?? 'abinash.ndtservices@gmail.com',
  };
});
