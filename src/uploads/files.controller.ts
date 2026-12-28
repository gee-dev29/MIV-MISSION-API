import {
  Controller,
  Get,
  Header,
  NotFoundException,
  Param,
  Redirect,
} from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { UploadsService } from './uploads.service';

@SkipThrottle()
@Controller('files')
export class FilesController {
  constructor(private readonly uploadsService: UploadsService) {}

  @Get(':bucket/:folder/:name')
  @Header('Cross-Origin-Resource-Policy', 'cross-origin')
  @Redirect()
  async view(@Param('folder') folder: string, @Param('name') name: string) {
    if (folder !== 'images' && folder !== 'videos') {
      throw new NotFoundException();
    }
    const url = await this.uploadsService.getViewUrl(`${folder}/${name}`);
    return { url, statusCode: 302 };
  }
}
