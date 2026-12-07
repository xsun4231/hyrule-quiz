import { Controller, Get, Query } from '@nestjs/common';
import { QuizService } from './quiz.service';
import type { QuizSet } from './quiz.types';

@Controller('api/quiz')
export class QuizController {
  constructor(private readonly quizService: QuizService) {}

  @Get('daily')
  daily(@Query('date') date?: string): { success: boolean; data: QuizSet } {
    return { success: true, data: this.quizService.daily(date) };
  }

  @Get('practice')
  practice(@Query('seed') seed?: string): { success: boolean; data: QuizSet } {
    return { success: true, data: this.quizService.practice(seed) };
  }
}
