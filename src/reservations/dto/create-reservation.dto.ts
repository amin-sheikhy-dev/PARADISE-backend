import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDateString, IsInt, IsUUID, Matches, Min } from 'class-validator';

export class CreateReservationDto {
  @ApiProperty({
    description: 'UUID of the room to reserve',
    example: '550e8400-e29b-41d4-a716-446655440000',
    format: 'uuid',
  })
  @IsUUID()
  roomId: string;

  @ApiProperty({
    description: 'Check-in date in YYYY-MM-DD format.',
    example: '2026-11-10',
    format: 'date',
  })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'checkIn must be YYYY-MM-DD' })
  @IsDateString({ strict: true })
  checkIn: string;

  @ApiProperty({
    description: 'Check-out date in YYYY-MM-DD format. Must be after check-in.',
    example: '2026-11-15',
    format: 'date',
  })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'checkOut must be YYYY-MM-DD' })
  @IsDateString({ strict: true })
  checkOut: string;

  @ApiProperty({
    description: 'Number of guests for the reservation',
    example: 2,
    minimum: 1,
  })
  @IsInt()
  @Min(1)
  @Type(() => Number)
  guests: number;
}
