import { Body, Controller, Delete, Get, Query, UseGuards } from '@nestjs/common';
import { FileTypeValidator, MaxFileSizeValidator, ParseBoolPipe } from '@nestjs/common';
import { Param, ParseFilePipe, ParseUUIDPipe, Patch, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { RoomsService } from './rooms.service.js';
import { CreateRoomDto } from './dto/create-room.dto.js';
import { UpdateRoomDto } from './dto/update-room.dto.js';
import { JwtGuard } from '../common/guards/jwt.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Role, Roles } from '../common/decorators/roles.decorator.js';
import { ApiBearerAuth, ApiConsumes, ApiQuery, ApiTags } from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';
import { RoomResponseDto } from './dto/room-response.dto.js';
import { FileInterceptor } from '@nestjs/platform-node';

function imagePipe(required: boolean) {
  return new ParseFilePipe({
    fileIsRequired: required,

    validators: [
      new MaxFileSizeValidator({ maxSize: 2 * 1024 * 1024 }),
      new FileTypeValidator({ fileType: /^image\/(jpeg|png|webp)$/ }),
    ],
  });
}

@ApiTags('Rooms')
@Controller('rooms')
export class RoomsController {
  constructor(private readonly roomsService: RoomsService) {}

  @Get()
  async getRooms() {
    const rooms = await this.roomsService.findAll();

    return plainToInstance(RoomResponseDto, rooms);
  }

  @Post()
  @UseGuards(JwtGuard, RolesGuard)
  @Roles(Role.Admin, Role.Owner)
  @UseInterceptors(FileInterceptor('image', { limits: { fileSize: 2 * 1024 * 1024 } }))
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  createRoom(@Body() roomData: CreateRoomDto, @UploadedFile(imagePipe(true)) image: any) {
    return this.roomsService.createRoom(roomData, image);
  }

  @Get(':id')
  @ApiQuery({ name: 'reservedDays', required: false, type: Boolean, description: 'Include reserved days' })
  async getRoom(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('reservedDays', new ParseBoolPipe({ optional: true })) reservedDays?: boolean,
  ) {
    const room = await this.roomsService.getOneRoom(id, reservedDays);
    return plainToInstance(RoomResponseDto, room);
  }

  @Patch(':id')
  @UseGuards(JwtGuard, RolesGuard)
  @Roles(Role.Admin, Role.Owner)
  @UseInterceptors(FileInterceptor('image', { limits: { fileSize: 2 * 1024 * 1024 } }))
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  updateRoom(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateRoomData: UpdateRoomDto,
    @UploadedFile(imagePipe(false)) image?: any,
  ) {
    return this.roomsService.updateRoom(id, updateRoomData, image);
  }

  @Delete(':id')
  @UseGuards(JwtGuard, RolesGuard)
  @Roles(Role.Admin, Role.Owner)
  @ApiBearerAuth()
  deleteRoom(@Param('id', ParseUUIDPipe) id: string) {
    return this.roomsService.deleteOne(id);
  }
}
