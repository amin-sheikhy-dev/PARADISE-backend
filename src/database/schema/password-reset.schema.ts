import { pgTable, uuid, varchar, timestamp } from 'drizzle-orm/pg-core';

export const passwordResets = pgTable('password_resets', {
  id: uuid('id').primaryKey().defaultRandom(),

  email: varchar('email', { length: 255 }).notNull().unique(),

  tokenHash: varchar('token_hash', { length: 255 }).notNull().unique(),

  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
});

export type PasswordReset = typeof passwordResets.$inferSelect;
export type NewPasswordReset = typeof passwordResets.$inferInsert;
