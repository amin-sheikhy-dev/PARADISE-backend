import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Reservation } from '../../reservations/entities/reservation.entity.js';
import type { Relation } from 'typeorm';

@Entity('rooms')
export class Room {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'room_number', type: 'int', unique: true })
  roomNumber: number;

  @Column('text')
  description: string;

  @Column({ name: 'max_guest', type: 'int' })
  maxGuest: number;

  @Column('numeric', {
    name: 'price_per_night',
    precision: 10,
    scale: 2,
    transformer: {
      to: (value: number) => value,
      from: (value: string) => Number(value),
    },
  })
  pricePerNight: number;

  @Column('text', { array: true })
  amenities: string[];

  @Column({ name: 'image_url' })
  imageUrl: string;

  @Column({ name: 'image_file_id' })
  imageFileId: string;

  @OneToMany(() => Reservation, (reservation) => reservation.room)
  reservations: Relation<Reservation[]>;
}
