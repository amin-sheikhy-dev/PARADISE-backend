import { defineRelations } from 'drizzle-orm';
import { users } from './schema/users.schema.js';
import { rooms } from './schema/rooms.schema.js';
import { reservations } from './schema/reservations.schema.js';

export const relations = defineRelations({ users, rooms, reservations }, (r) => ({
  users: {
    reservations: r.many.reservations(),
  },

  rooms: {
    reservations: r.many.reservations(),
  },

  reservations: {
    user: r.one.users({
      from: r.reservations.userId,
      to: r.users.id,
    }),

    room: r.one.rooms({
      from: r.reservations.roomId,
      to: r.rooms.id,
    }),
  },
}));
