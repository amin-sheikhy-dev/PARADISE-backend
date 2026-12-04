import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import ImageKit, { toFile } from '@imagekit/nodejs';

@Injectable()
export class ImagekitService {
  private readonly logger = new Logger(ImagekitService.name);
  private readonly client: ImageKit;

  constructor(config: ConfigService) {
    this.client = new ImageKit({ privateKey: config.getOrThrow<string>('IMAGEKIT_PRIVATE_KEY') });
  }
  //Express.Multer.File
  async upload(file: any, folder: string) {
    const res = await this.client.files.upload({
      file: await toFile(file.buffer, file.originalname),

      fileName: file.originalname,

      folder,

      useUniqueFileName: true,
    });

    if (!res.url || !res.fileId) {
      throw new InternalServerErrorException('Image upload failed');
    }

    return { url: res.url, fileId: res.fileId };
  }

  async delete(fileId: string) {
    try {
      await this.client.files.delete(fileId);
    } catch (err) {
      this.logger.warn(`Failed to delete image ${fileId}: ${String(err)}`);
    }
  }
}
