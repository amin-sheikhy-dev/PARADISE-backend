import { Module } from '@nestjs/common';
import { RoomsService } from './rooms.service.js';
import { RoomsController } from './rooms.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Room } from './entities/room.entity.js';
import { ImagekitModule } from '../imagekit/imagekit.module.js';

@Module({
  imports: [TypeOrmModule.forFeature([Room]), ImagekitModule],
  controllers: [RoomsController],
  providers: [RoomsService],
  exports: [RoomsService],
})
export class RoomsModule {}
