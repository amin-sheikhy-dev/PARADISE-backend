import { pgTable, uuid, date, integer } from 'drizzle-orm/pg-core';
import { users } from './users.schema.js';
import { rooms } from './rooms.schema.js';

export const reservations = pgTable('reservations', {
  id: uuid('id').defaultRandom().primaryKey(),

  checkIn: date('check_in').notNull(),

  checkOut: date('check_out').notNull(),

  guests: integer('guests').notNull(),

  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),

  roomId: uuid('room_id')
    .notNull()
    .references(() => rooms.id),
});

export type Reservation = typeof reservations.$inferSelect;
export type NewReservation = typeof reservations.$inferInsert;
