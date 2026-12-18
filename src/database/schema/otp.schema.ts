import { pgTable, uuid, varchar, timestamp, integer } from 'drizzle-orm/pg-core';

export const otps = pgTable('otps', {
  id: uuid('id').primaryKey().defaultRandom(),

  email: varchar('email', { length: 255 }).notNull().unique(),

  passwordHash: varchar('password_hash', { length: 255 }).notNull(),

  codeHash: varchar('code_hash', { length: 255 }).notNull(),

  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),

  attempts: integer('attempts').notNull().default(0),
});

export type Otp = typeof otps.$inferSelect;
export type NewOtp = typeof otps.$inferInsert;
