import { Module } from '@nestjs/common';
import { TasksService } from './tasks.service.js';

@Module({
  imports: [],
  providers: [TasksService],
})
export class TasksModule {}
