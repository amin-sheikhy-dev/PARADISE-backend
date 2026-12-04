import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ReservationsService } from './reservations.service.js';
import { JwtGuard } from '../common/guards/jwt.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { CreateReservationDto } from './dto/create-reservation.dto.js';
import { UpdateReservationDto } from './dto/update-reservation.dto.js';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { type AuthenticatedUser } from '../common/strategies/jwt.strategy.js';

@ApiTags('Reservations')
@Controller('reservations')
@ApiBearerAuth()
@UseGuards(JwtGuard, RolesGuard)
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  @Get()
  getAllReservations(@CurrentUser('id') currentUserId: string) {
    return this.reservationsService.findAllReservations(currentUserId);
  }

  @Post()
  createReservation(@Body() reservationData: CreateReservationDto, @CurrentUser('id') currentUserId: string) {
    return this.reservationsService.createReservation(reservationData, currentUserId);
  }

  @Get(':id')
  getReservation(@Param('id', ParseUUIDPipe) id: string, @CurrentUser('id') currentUserId: string) {
    return this.reservationsService.getOneReservation(id, currentUserId);
  }

  @Patch(':id')
  updateReservation(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateReservationData: UpdateReservationDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    return this.reservationsService.updateReservation(id, updateReservationData, currentUser);
  }

  @Delete(':id')
  deleteReservation(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() currentUser: AuthenticatedUser) {
    return this.reservationsService.deleteReservation(id, currentUser);
  }
}
