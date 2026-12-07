export interface BankQuestion {
  id: string;
  game: string;
  q: string;
  options: string[];
  answer: number;
  explain: string;
}

export interface QuizQuestion {
  id: string;
  game: string;
  q: string;
  options: string[];
  answer: number;
  explain: string;
}

export interface QuizSet {
  date: string;
  questions: QuizQuestion[];
}
