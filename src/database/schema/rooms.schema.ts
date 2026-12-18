import { pgTable, uuid, integer, text, numeric } from 'drizzle-orm/pg-core';

export const rooms = pgTable('rooms', {
  id: uuid('id').defaultRandom().primaryKey(),

  roomNumber: integer('room_number').notNull().unique(),

  description: text('description').notNull(),

  maxGuest: integer('max_guest').notNull(),

  pricePerNight: numeric('price_per_night', { precision: 10, scale: 2, mode: 'number' }).notNull(),

  amenities: text('amenities').array().notNull(),

  imageUrl: text('image_url').notNull(),

  imageFileId: text('image_file_id').notNull(),
});

export type Room = typeof rooms.$inferSelect;
export type NewRoom = typeof rooms.$inferInsert;
