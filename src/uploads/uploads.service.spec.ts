import {
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as Minio from 'minio';
import { UploadsService } from './uploads.service';

const mockBucketExists = jest.fn();
const mockMakeBucket = jest.fn();
const mockSetBucketPolicy = jest.fn();
const mockPutObject = jest.fn();

jest.mock('minio', () => ({
  Client: jest.fn().mockImplementation(() => ({
    bucketExists: mockBucketExists,
    makeBucket: mockMakeBucket,
    setBucketPolicy: mockSetBucketPolicy,
    putObject: mockPutObject,
  })),
}));

describe('UploadsService', () => {
  const createConfigService = (overrides: Record<string, unknown> = {}) =>
    ({
      get: jest.fn((key: string) => {
        const values: Record<string, unknown> = {
          MINIO_ENDPOINT: 'localhost',
          MINIO_PORT: 9000,
          MINIO_USE_SSL: false,
          MINIO_ACCESS_KEY: 'minioadmin',
          MINIO_SECRET_KEY: 'minioadmin',
          MINIO_BUCKET: 'miv-mission-uploads',
          MINIO_PUBLIC_URL: 'http://localhost:9000',
          ...overrides,
        };
        return values[key];
      }),
    }) as unknown as ConfigService;

  beforeEach(() => {
    jest.clearAllMocks();
    mockBucketExists.mockResolvedValue(true);
    mockMakeBucket.mockResolvedValue(undefined);
    mockSetBucketPolicy.mockResolvedValue(undefined);
    mockPutObject.mockResolvedValue({ etag: 'etag-1' });
  });

  it('uploads an image to MinIO and creates the bucket with public-read policy if missing', async () => {
    mockBucketExists.mockResolvedValue(false);
    const service = new UploadsService(createConfigService());
    const file = {
      originalname: 'avatar.png',
      mimetype: 'image/png',
      size: 128,
      buffer: Buffer.from('png-bytes'),
    } as Express.Multer.File;

    const result = await service.uploadImage(file);

    expect(Minio.Client).toHaveBeenCalledWith({
      endPoint: 'localhost',
      port: 9000,
      useSSL: false,
      accessKey: 'minioadmin',
      secretKey: 'minioadmin',
    });
    expect(mockMakeBucket).toHaveBeenCalledWith('miv-mission-uploads');
    expect(mockSetBucketPolicy).toHaveBeenCalledWith(
      'miv-mission-uploads',
      expect.stringContaining('s3:GetObject'),
    );
    expect(mockPutObject).toHaveBeenCalledWith(
      'miv-mission-uploads',
      expect.stringMatching(/^images\/[0-9a-f-]+\.png$/),
      file.buffer,
      128,
      { 'Content-Type': 'image/png' },
    );
    expect(result.url).toMatch(
      /^http:\/\/localhost:9000\/miv-mission-uploads\/images\/[0-9a-f-]+\.png$/,
    );
    expect(result.key).toMatch(/^images\/[0-9a-f-]+\.png$/);
    expect(result.mimeType).toBe('image/png');
    expect(result.size).toBe(128);
  });

  it('uploads a video to MinIO under the videos prefix', async () => {
    const service = new UploadsService(
      createConfigService({
        MINIO_PUBLIC_URL: '',
        MINIO_USE_SSL: true,
        MINIO_PORT: 443,
        MINIO_ENDPOINT: 'cdn.example.org',
      }),
    );
    const file = {
      originalname: 'field-report',
      mimetype: 'video/mp4',
      size: 4096,
      buffer: Buffer.from('mp4-bytes'),
    } as Express.Multer.File;

    const result = await service.uploadVideo(file);

    expect(mockPutObject).toHaveBeenCalledWith(
      'miv-mission-uploads',
      expect.stringMatching(/^videos\/[0-9a-f-]+\.mp4$/),
      file.buffer,
      4096,
      { 'Content-Type': 'video/mp4' },
    );
    expect(result.url).toMatch(
      /^https:\/\/cdn\.example\.org\/miv-mission-uploads\/videos\/[0-9a-f-]+\.mp4$/,
    );
  });

  it('throws BadRequestException when no file is provided', async () => {
    const service = new UploadsService(createConfigService());
    await expect(service.uploadImage(undefined)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(service.uploadVideo(undefined)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('throws ServiceUnavailableException when MinIO credentials are missing', async () => {
    const service = new UploadsService(
      createConfigService({ MINIO_ACCESS_KEY: '', MINIO_SECRET_KEY: '' }),
    );
    const file = {
      originalname: 'photo.jpg',
      mimetype: 'image/jpeg',
      size: 100,
      buffer: Buffer.from('jpg'),
    } as Express.Multer.File;

    await expect(service.uploadImage(file)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
