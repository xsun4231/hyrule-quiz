import { Injectable } from '@nestjs/common';
import { QuizService, CARD_SIZE, DAILY_SIZE } from '../quiz/quiz.service';
import type { CardData } from './card-data.types';

@Injectable()
export class CardDataService {
  constructor(private readonly quizService: QuizService) {}

  buildCardData(_openId?: string, _delegateToken?: string): CardData {
    const daily = this.quizService.daily();
    return {
      contractVersion: '1.0.0',
      displayMode: 'quiz',
      views: {
        quiz: {
          date: daily.date,
          total: DAILY_SIZE,
          questions: daily.questions.slice(0, CARD_SIZE),
        },
      },
      meta: { source: 'daily' },
    };
  }

  buildDyCardResponse(openId?: string, delegateToken?: string): { success: boolean; data: string } {
    try {
      const payload = this.buildCardData(openId, delegateToken);
      return { success: true, data: JSON.stringify(payload) };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : '获取卡片数据失败';
      console.error('[CardData] build failed:', error);
      return { success: false, data: JSON.stringify({ error: message }) };
    }
  }
}
