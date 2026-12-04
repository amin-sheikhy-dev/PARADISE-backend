import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ImagekitService } from '../imagekit/imagekit.service.js';
import { CreateRoomDto } from './dto/create-room.dto.js';
import { UpdateRoomDto } from './dto/update-room.dto.js';
import { InjectRepository } from '@nestjs/typeorm';
import { Room } from './entities/room.entity.js';
import { Repository } from 'typeorm';

@Injectable()
export class RoomsService {
  constructor(
    @InjectRepository(Room) private readonly roomRepo: Repository<Room>,
    private readonly imagekitService: ImagekitService,
  ) {}

  findAll() {
    return this.roomRepo.find();
  }

  async getOneRoom(id: string, reservedDays?: boolean) {
    const room = await this.roomRepo.findOne({
      where: { id: id },

      relations: { reservations: !!reservedDays },
    });

    if (!room) throw new NotFoundException('room not found');

    return room;
  }

  async createRoom(roomData: CreateRoomDto, image: any) {
    if (await this.roomRepo.existsBy({ roomNumber: roomData.roomNumber })) {
      throw new ConflictException('This room already exists');
    }

    const { url, fileId } = await this.imagekitService.upload(image, '/rooms');

    try {
      const room = this.roomRepo.create({ ...roomData, imageUrl: url, imageFileId: fileId });
      return await this.roomRepo.save(room);
    } catch (err) {
      await this.imagekitService.delete(fileId);
      throw err;
    }
  }

  async updateRoom(id: string, updateRoomData: UpdateRoomDto, image?: any) {
    const hasFields = Object.values(updateRoomData).some((value) => value !== undefined);

    if (!hasFields && !image) {
      throw new BadRequestException('At least one field or an image is required');
    }

    const room = await this.roomRepo.findOneBy({ id });
    if (!room) throw new NotFoundException('room not found');

    if (
      updateRoomData.roomNumber &&
      updateRoomData.roomNumber !== room.roomNumber &&
      (await this.roomRepo.existsBy({ roomNumber: updateRoomData.roomNumber }))
    ) {
      throw new ConflictException('This room number already exists');
    }

    const oldFileId = room.imageFileId;
    let newFileId: string | undefined;

    Object.assign(room, updateRoomData);

    if (image) {
      const uploaded = await this.imagekitService.upload(image, '/rooms');
      newFileId = uploaded.fileId;
      room.imageUrl = uploaded.url;
      room.imageFileId = uploaded.fileId;
    }

    try {
      const saved = await this.roomRepo.save(room);

      if (newFileId && oldFileId) await this.imagekitService.delete(oldFileId);

      return saved;
    } catch (err) {
      if (newFileId) await this.imagekitService.delete(newFileId);

      throw err;
    }
  }

  async deleteOne(id: string) {
    const room = await this.roomRepo.findOne({
      where: { id: id },

      relations: {
        reservations: true,
      },
    });

    if (!room) {
      throw new NotFoundException('Room not found');
    }

    if (room.reservations.length > 0) {
      throw new ConflictException({
        message: 'Cannot delete a room that has reservations',
        reservations: room.reservations,
      });
    }

    const fileId = room.imageFileId;

    await this.roomRepo.remove(room);

    if (fileId) await this.imagekitService.delete(fileId);

    return { message: 'room deleted!' };
  }
}
