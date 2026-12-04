import { Exclude, Expose, Type } from 'class-transformer';

@Exclude()
class RoomReservationResponseDto {
  @Expose()
  checkIn: string;

  @Expose()
  checkOut: string;
}

@Exclude()
export class RoomResponseDto {
  @Expose()
  id: string;

  @Expose()
  roomNumber: number;

  @Expose()
  description: string;

  @Expose()
  maxGuest: number;

  @Expose()
  pricePerNight: number;

  @Expose()
  amenities: string[];

  @Expose()
  imageUrl: string;

  @Expose()
  @Type(() => RoomReservationResponseDto)
  reservations?: RoomReservationResponseDto[];
}
