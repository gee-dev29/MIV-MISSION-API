import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import * as Minio from 'minio';
import { extname } from 'path';
import { UploadResponseDto } from './dto/upload-response.dto';

const MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
  'video/ogg': '.ogv',
};

interface MinioConfiguration {
  endPoint: string;
  port: number;
  useSSL: boolean;
  accessKey: string;
  secretKey: string;
  bucket: string;
  publicUrl?: string;
}

@Injectable()
export class UploadsService {
  private client: Minio.Client | null = null;
  private bucketReadyPromise: Promise<void> | null = null;

  constructor(private readonly configService: ConfigService) {}

  async uploadImage(file?: Express.Multer.File): Promise<UploadResponseDto> {
    return this.uploadToMinio('images', file);
  }

  async uploadVideo(file?: Express.Multer.File): Promise<UploadResponseDto> {
    return this.uploadToMinio('videos', file);
  }
  getViewUrl(key: string): Promise<string> {
    const config = this.getConfiguration();
    const client = this.getOrCreateClient(config);
    return client.presignedGetObject(config.bucket, key, 60 * 60);
  }

  private async uploadToMinio(
    folder: 'images' | 'videos',
    file?: Express.Multer.File,
  ): Promise<UploadResponseDto> {
    if (!file || !file.buffer) {
      throw new BadRequestException('File is required');
    }

    const config = this.getConfiguration();
    const client = this.getOrCreateClient(config);
    await this.ensureBucketExists(client, config.bucket);

    const extension = this.resolveExtension(file);
    const key = `${folder}/${randomUUID()}${extension}`;

    await client.putObject(config.bucket, key, file.buffer, file.size, {
      'Content-Type': file.mimetype,
    });

    return {
      message: `${folder === 'images' ? 'Image' : 'Video'} uploaded successfully.`,
      url: this.buildPublicUrl(config, key),
      key,
      mimeType: file.mimetype,
      size: file.size,
    };
  }

  private getConfiguration(): MinioConfiguration {
    const endPoint = this.configService.get<string>('MINIO_ENDPOINT')?.trim();
    const accessKey = this.configService
      .get<string>('MINIO_ACCESS_KEY')
      ?.trim();
    const secretKey = this.configService
      .get<string>('MINIO_SECRET_KEY')
      ?.trim();
    const bucket = this.configService.get<string>('MINIO_BUCKET')?.trim();
    const port = this.configService.get<number>('MINIO_PORT') ?? 9000;
    const useSSL = this.configService.get<boolean>('MINIO_USE_SSL') ?? false;
    const publicUrl = this.configService
      .get<string>('MINIO_PUBLIC_URL')
      ?.trim();

    if (!endPoint || !accessKey || !secretKey || !bucket) {
      throw new ServiceUnavailableException(
        'MinIO object storage is not configured',
      );
    }

    return {
      endPoint,
      port,
      useSSL,
      accessKey,
      secretKey,
      bucket,
      ...(publicUrl ? { publicUrl } : {}),
    };
  }

  private getOrCreateClient(config: MinioConfiguration): Minio.Client {
    if (!this.client) {
      this.client = new Minio.Client({
        endPoint: config.endPoint,
        port: config.port,
        useSSL: config.useSSL,
        accessKey: config.accessKey,
        secretKey: config.secretKey,
      });
    }
    return this.client;
  }

  private async ensureBucketExists(
    client: Minio.Client,
    bucket: string,
  ): Promise<void> {
    if (!this.bucketReadyPromise) {
      this.bucketReadyPromise = (async () => {
        const exists = await client.bucketExists(bucket);
        if (!exists) {
          await client.makeBucket(bucket);
          const publicReadPolicy = {
            Version: '2012-10-17',
            Statement: [
              {
                Effect: 'Allow',
                Principal: { AWS: ['*'] },
                Action: ['s3:GetObject'],
                Resource: [`arn:aws:s3:::${bucket}/*`],
              },
            ],
          };
          await client.setBucketPolicy(
            bucket,
            JSON.stringify(publicReadPolicy),
          );
        }
      })().catch((error) => {
        this.bucketReadyPromise = null;
        throw error;
      });
    }

    await this.bucketReadyPromise;
  }

  private resolveExtension(file: Express.Multer.File): string {
    const originalExtension = extname(file.originalname || '').toLowerCase();
    if (originalExtension) {
      return originalExtension;
    }
    return MIME_EXTENSIONS[file.mimetype] ?? '';
  }

  private buildPublicUrl(config: MinioConfiguration, key: string): string {
    if (config.publicUrl) {
      const base = config.publicUrl.replace(/\/+$/, '');
      return `${base}/${config.bucket}/${key}`;
    }
    const protocol = config.useSSL ? 'https' : 'http';
    const omitPort =
      (config.useSSL && config.port === 443) ||
      (!config.useSSL && config.port === 80);
    const hostPort = omitPort
      ? config.endPoint
      : `${config.endPoint}:${config.port}`;
    return `${protocol}://${hostPort}/${config.bucket}/${key}`;
  }
}
