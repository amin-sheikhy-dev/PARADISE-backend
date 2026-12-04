import { ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray } from 'class-validator';
import { IsInt, IsNotEmpty, IsNumber, IsString, Max, Min } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class CreateRoomDto {
  @ApiProperty({
    description: 'Unique room number',
    example: 112,
    minimum: 1,
  })
  @IsInt()
  @Min(1)
  @Type(() => Number)
  roomNumber: number;

  @ApiProperty({
    description: 'Description of the room and its facilities',
    example: 'A spacious double room with a mountain view.',
    minLength: 10,
  })
  @IsNotEmpty()
  @IsString()
  description: string;

  @ApiProperty({
    description: 'Maximum number of guests allowed in the room',
    example: 5,
    minimum: 1,
    maximum: 20,
  })
  @IsInt()
  @Min(1)
  @Max(20)
  @Type(() => Number)
  maxGuest: number;

  @ApiProperty({
    description: 'Price per night in Iranian rials',
    example: 2_400_000,
    minimum: 0,
  })
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  pricePerNight: number;

  @ApiProperty({
    description: 'List of amenities available in the room',
    example: ['WiFi', 'TV', 'Heater'],
    type: [String],
    minItems: 2,
    maxItems: 12,
  })
  @IsArray()
  @IsString({ each: true })
  @ArrayMinSize(1)
  @ArrayMaxSize(12)
  @ArrayUnique()
  @Transform(({ value }) => (Array.isArray(value) ? value : [value]))
  amenities: string[];

  // این پراپرتی فقط برای داکیومنته و تاثیری توی رونذ ولیدیشن نداره
  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: 'Room image (jpeg, png, webp - max 2MB)',
  })
  image: any;
}
