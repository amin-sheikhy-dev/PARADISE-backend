import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { eq } from 'drizzle-orm';
import { ImagekitService } from '../imagekit/imagekit.service.js';
import { CreateRoomDto } from './dto/create-room.dto.js';
import { UpdateRoomDto } from './dto/update-room.dto.js';
import { rooms } from '../database/schema/rooms.schema.js';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { relations } from '../database/relations.js';

@Injectable()
export class RoomsService {
  constructor(
    @InjectDrizzle() private readonly db: NodePgDatabase<typeof relations>,
    private readonly imagekitService: ImagekitService,
  ) {}

  findAll() {
    return this.db.query.rooms.findMany();
  }

  async getOneRoom(id: string, reservedDays?: boolean) {
    const room = await this.db.query.rooms.findFirst({
      where: { id },
      // اگر reservedDays == true، رزروها هم واکشی می‌شوند
      ...(reservedDays ? { with: { reservations: true } } : {}),
    });

    if (!room) throw new NotFoundException('room not found');

    return room;
  }

  async createRoom(roomData: CreateRoomDto, image: any) {
    // بررسی وجود roomNumber
    const [existing] = await this.db
      .select({ id: rooms.id })
      .from(rooms)
      .where(eq(rooms.roomNumber, roomData.roomNumber))
      .limit(1);

    if (existing) {
      throw new ConflictException('This room already exists');
    }

    const { url, fileId } = await this.imagekitService.upload(image, '/rooms');

    try {
      const [room] = await this.db
        .insert(rooms)
        .values({
          ...roomData,
          imageUrl: url,
          imageFileId: fileId,
        })
        .returning();

      return room;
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

    const [room] = await this.db.select().from(rooms).where(eq(rooms.id, id)).limit(1);

    if (!room) throw new NotFoundException('room not found');

    // بررسی تکراری بودن roomNumber (اگر تغییر کرده باشد)
    if (updateRoomData.roomNumber && updateRoomData.roomNumber !== room.roomNumber) {
      const [existing] = await this.db
        .select({ id: rooms.id })
        .from(rooms)
        .where(eq(rooms.roomNumber, updateRoomData.roomNumber))
        .limit(1);

      if (existing) {
        throw new ConflictException('This room number already exists');
      }
    }

    const oldFileId = room.imageFileId;
    let newFileId: string | undefined;

    // فقط فیلدهای defined را در set می‌گذاریم
    const setData = Object.fromEntries(Object.entries(updateRoomData).filter(([, v]) => v !== undefined)) as Partial<
      typeof rooms.$inferInsert
    >;

    if (image) {
      const uploaded = await this.imagekitService.upload(image, '/rooms');
      newFileId = uploaded.fileId;
      setData.imageUrl = uploaded.url;
      setData.imageFileId = uploaded.fileId;
    }

    try {
      const [saved] = await this.db.update(rooms).set(setData).where(eq(rooms.id, id)).returning();

      if (newFileId && oldFileId) {
        await this.imagekitService.delete(oldFileId);
      }

      return saved;
    } catch (err) {
      if (newFileId) {
        await this.imagekitService.delete(newFileId);
      }
      throw err;
    }
  }

  async deleteOne(id: string) {
    const room = await this.db.query.rooms.findFirst({
      where: { id },
      with: { reservations: true },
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

    await this.db.delete(rooms).where(eq(rooms.id, id));

    if (fileId) {
      await this.imagekitService.delete(fileId);
    }

    return { message: 'room deleted!' };
  }
}
