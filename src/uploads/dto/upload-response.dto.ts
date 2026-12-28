import { ApiProperty } from '@nestjs/swagger';

export class UploadResponseDto {
  @ApiProperty({
    example: 'Image uploaded successfully.',
    description: 'Human-readable result message for the client.',
  })
  message!: string;

  @ApiProperty({
    example:
      'http://localhost:9000/miv-mission-uploads/images/550e8400-e29b-41d4-a716-446655440000.jpg',
    format: 'url',
    description: 'Public URL of the uploaded media file in MinIO.',
  })
  url!: string;

  @ApiProperty({
    example: 'images/550e8400-e29b-41d4-a716-446655440000.jpg',
    description: 'Object key inside the MinIO bucket.',
  })
  key!: string;

  @ApiProperty({
    example: 'image/jpeg',
    description: 'MIME type of the uploaded file.',
  })
  mimeType!: string;

  @ApiProperty({
    example: 204800,
    description: 'File size in bytes.',
  })
  size!: number;
}
