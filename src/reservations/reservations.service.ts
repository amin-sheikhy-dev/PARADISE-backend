import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, gt, lt, ne } from 'drizzle-orm';
import { Role } from '../common/decorators/roles.decorator.js';
import { CreateReservationDto } from './dto/create-reservation.dto.js';
import { UpdateReservationDto } from './dto/update-reservation.dto.js';
import { rooms } from '../database/schema/rooms.schema.js';
import { reservations } from '../database/schema/reservations.schema.js';
import type { AuthenticatedUser } from '../common/strategies/jwt.strategy.js';
import { relations } from '../database/relations.js';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';

@Injectable()
export class ReservationsService {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase<typeof relations>) {}

  // همهٔ رزروهای کاربر جاری
  findAllReservations(currentUserId: string) {
    return this.db.query.reservations.findMany({
      where: { userId: currentUserId },
    });
  }

  // ایجاد رزرو جدید (با قفل روی اتاق + بررسی تداخل تاریخ)
  async createReservation({ checkIn, checkOut, guests, roomId }: CreateReservationDto, currentUserId: string) {
    return this.db.transaction(async (tx) => {
      // قفل pessimistic_write روی اتاق
      const [room] = await tx.select().from(rooms).where(eq(rooms.id, roomId)).for('update');

      if (!room) throw new NotFoundException('room not found!');

      if (guests > room.maxGuest) {
        throw new BadRequestException(`This room allows at most ${room.maxGuest} guests`);
      }

      // بررسی تداخل تاریخ: existing.checkIn < checkOut AND existing.checkOut > checkIn
      const [conflict] = await tx
        .select({ id: reservations.id })
        .from(reservations)
        .where(and(eq(reservations.roomId, room.id), lt(reservations.checkIn, checkOut), gt(reservations.checkOut, checkIn)))
        .limit(1);

      if (conflict) throw new ConflictException('Room is not available for these dates');

      const [reservation] = await tx
        .insert(reservations)
        .values({
          checkIn,
          checkOut,
          guests,
          userId: currentUserId,
          roomId: room.id,
        })
        .returning();

      return reservation;
    });
  }

  // دریافت یک رزرو متعلق به کاربر جاری
  async getOneReservation(id: string, currentUserId: string) {
    const reservation = await this.db.query.reservations.findFirst({
      where: { id, userId: currentUserId },
    });

    if (!reservation) throw new NotFoundException('reservation not found!');

    return reservation;
  }

  // به‌روزرسانی رزرو
  async updateReservation(id: string, dto: UpdateReservationDto, currentUser: AuthenticatedUser) {
    return this.db.transaction(async (tx) => {
      // واکشی رزرو + اتاق مرتبط (با قفل روی اتاق)
      const [initial] = await tx
        .select()
        .from(reservations)
        .where(and(eq(reservations.id, id), eq(reservations.userId, currentUser.id)))
        .limit(1);

      if (!initial) throw new NotFoundException('reservation not found!');

      const [room] = await tx.select().from(rooms).where(eq(rooms.id, initial.roomId)).for('update');

      if (!room) throw new NotFoundException('room not found!');

      const newCheckIn = dto.checkIn ?? initial.checkIn;
      const newCheckOut = dto.checkOut ?? initial.checkOut;
      const newGuests = dto.guests ?? initial.guests;

      if (newCheckIn >= newCheckOut) {
        throw new BadRequestException('checkOut must be after checkIn');
      }

      if (newGuests > room.maxGuest) {
        throw new BadRequestException(`This room allows at most ${room.maxGuest} guests`);
      }

      // بررسی تداخل (با استثنای خود رزرو جاری)
      const [conflict] = await tx
        .select({ id: reservations.id })
        .from(reservations)
        .where(
          and(
            ne(reservations.id, id),
            eq(reservations.roomId, room.id),
            lt(reservations.checkIn, newCheckOut),
            gt(reservations.checkOut, newCheckIn),
          ),
        )
        .limit(1);

      if (conflict) throw new ConflictException('Room is not available for these dates');

      const [updated] = await tx
        .update(reservations)
        .set({
          checkIn: newCheckIn,
          checkOut: newCheckOut,
          guests: newGuests,
        })
        .where(eq(reservations.id, id))
        .returning();

      return updated;
    });
  }

  // حذف رزرو (ادمین/اونر می‌توانند هر رزروی را حذف کنند)
  async deleteReservation(id: string, currentUser: AuthenticatedUser) {
    const isAdminOrOwner: boolean = [Role.Owner, Role.Admin].includes(currentUser.role);

    const [reservation] = await this.db
      .select({ id: reservations.id })
      .from(reservations)
      .where(isAdminOrOwner ? eq(reservations.id, id) : and(eq(reservations.id, id), eq(reservations.userId, currentUser.id)))
      .limit(1);

    if (!reservation) throw new NotFoundException('reservation not found!');

    await this.db.delete(reservations).where(eq(reservations.id, id));

    return { message: 'The reserved room has been deleted!' };
  }
}
