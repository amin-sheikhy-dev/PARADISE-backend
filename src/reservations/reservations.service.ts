import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, LessThan, MoreThan, Not, Repository } from 'typeorm';
import { Reservation } from './entities/reservation.entity.js';
import { Role } from '../users/entities/user.entity.js';
import { CreateReservationDto } from './dto/create-reservation.dto.js';
import { UpdateReservationDto } from './dto/update-reservation.dto.js';
import { Room } from '../rooms/entities/room.entity.js';
import { type AuthenticatedUser } from '../common/strategies/jwt.strategy.js';

@Injectable()
export class ReservationsService {
  constructor(
    @InjectRepository(Reservation) private readonly reservationRepo: Repository<Reservation>,
    private readonly dataSource: DataSource,
  ) {}

  findAllReservations(currentUserId: string) {
    return this.reservationRepo.find({
      where: { user: { id: currentUserId } },
    });
  }

  async createReservation({ checkIn, checkOut, guests, roomId }: CreateReservationDto, currentUserId: string) {
    return this.dataSource.transaction(async (manager) => {
      const room = await manager.findOne(Room, {
        where: { id: roomId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!room) throw new NotFoundException('room not found!');

      if (guests > room.maxGuest) {
        throw new BadRequestException(`This room allows at most ${room.maxGuest} guests`);
      }

      const conflict = await manager.exists(Reservation, {
        where: {
          room: { id: room.id },
          checkIn: LessThan(checkOut),
          checkOut: MoreThan(checkIn),
        },
      });

      if (conflict) throw new ConflictException('Room is not available for these dates');

      const reservation = manager.create(Reservation, {
        checkIn,
        checkOut,
        guests,
        user: { id: currentUserId },
        room: { id: room.id },
      });

      return manager.save(reservation);
    });
  }

  async getOneReservation(id: string, currentUserId: string) {
    const reservation = await this.reservationRepo.findOne({
      where: { id, user: { id: currentUserId } },
    });

    if (!reservation) throw new NotFoundException('reservation not found!');

    return reservation;
  }

  async updateReservation(id: string, dto: UpdateReservationDto, currentUser: AuthenticatedUser) {
    return this.dataSource.transaction(async (manager) => {
      const initial = await manager.findOne(Reservation, {
        where: { id, user: { id: currentUser.id } },
        relations: { room: true },
      });

      if (!initial) throw new NotFoundException('reservation not found!');

      const room = await manager.findOne(Room, {
        where: { id: initial.room.id },
        lock: { mode: 'pessimistic_write' },
      });

      if (!room) throw new NotFoundException('room not found!');

      const reservation = await manager.findOne(Reservation, {
        where: { id, user: { id: currentUser.id } },
        relations: { room: true },
      });

      if (!reservation) throw new NotFoundException('reservation not found!');

      const newCheckIn = dto.checkIn ?? reservation.checkIn;
      const newCheckOut = dto.checkOut ?? reservation.checkOut;
      const newGuests = dto.guests ?? reservation.guests;

      if (newCheckIn >= newCheckOut) {
        throw new BadRequestException('checkOut must be after checkIn');
      }

      if (newGuests > room.maxGuest) {
        throw new BadRequestException(`This room allows at most ${room.maxGuest} guests`);
      }

      const conflict = await manager.exists(Reservation, {
        where: {
          id: Not(id),
          room: { id: room.id },
          checkIn: LessThan(newCheckOut),
          checkOut: MoreThan(newCheckIn),
        },
      });

      if (conflict) throw new ConflictException('Room is not available for these dates');

      Object.assign(reservation, { checkIn: newCheckIn, checkOut: newCheckOut, guests: newGuests });

      return manager.save(reservation);
    });
  }

  // delete reservation by owner, admin or user
  async deleteReservation(id: string, currentUser: AuthenticatedUser) {
    const isAdminOrOwner: boolean = [Role.Owner, Role.Admin].includes(currentUser.role);

    const reservation = await this.reservationRepo.findOne({
      where: isAdminOrOwner ? { id } : { id, user: { id: currentUser.id } },
    });

    if (!reservation) throw new NotFoundException('reservation not found!');

    await this.reservationRepo.remove(reservation);

    return { message: 'The reserved room has been deleted!' };
  }
}
