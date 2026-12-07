export interface QuizQuestion {
  id: string;
  game: string;
  q: string;
  options: string[];
  answer: number;
  explain: string;
}

export interface DailyQuizView {
  date: string;
  total: number;
  questions: QuizQuestion[];
}

export interface CardDataViews {
  quiz: DailyQuizView;
}

export interface CardData {
  contractVersion: string;
  displayMode: string;
  views: CardDataViews;
  meta?: {
    source?: string;
  };
}

export interface DyCardApiResponse {
  success: boolean;
  data: string;
}
