import { sql } from 'drizzle-orm';
import { pgTable, uuid, varchar, pgEnum, date, unique, uniqueIndex } from 'drizzle-orm/pg-core';
import { Role } from '../../common/decorators/roles.decorator.js';

export const roleEnum = pgEnum('users_role_enum', [Role.User, Role.Admin, Role.Owner]);

export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    email: varchar('email').notNull().unique(),

    password: varchar('password').notNull(),

    role: roleEnum('role').notNull(),

    createdAt: date('created_at').notNull().defaultNow(),

    updatedAt: date('updated_at').notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('only_one_owner')
      .on(table.role)
      .where(sql`${table.role} = 'owner'`),
  ],
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
