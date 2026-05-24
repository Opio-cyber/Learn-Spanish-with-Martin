import { ChapterMeta } from "./chaptersData";

export interface LessonData {
  title: string;
  explanation: string;
  vocabulary: Array<{
    spanish: string;
    english: string;
    pronunciation: string;
    context: string;
  }>;
  numbersOrMoneyFocus?: string;
  multipleChoice: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
  structuredQuestions: Array<{
    id: string;
    question: string;
    instruction: string;
    referenceAnswer: string;
  }>;
  listeningChallenge: {
    voiceMessageSpanish: string;
    englishTranslation: string;
    hint: string;
  };
  speakingChallenge: {
    targetSpanish: string;
    englishMeaning: string;
    pronunciationPhonetic: string;
  };
}

export interface UserProgress {
  unlockedChapters: number[]; // Array of chapter indexes, e.g., [1, 2]
  completedChapters: Record<number, {
    score: number;
    passed: boolean;
    date: string;
  }>;
  streak: number;
  lastActive: string | null;
  xp: number;
}

export interface QuizState {
  multipleChoiceAnswers: Record<number, number>; // index of question -> user choice index
  structuredAnswers: Record<string, string>; // questionId -> user typed response
  results: Record<string, { passed: boolean; score: number; feedback: string }>; // questionId -> grading
  isSubmitting: boolean;
  score: number | null;
  passed: boolean | null;
  showFeedbackModal: boolean;
}

export interface Message {
  sender: 'student' | 'martin';
  text: string;
  timestamp: string;
  corrections?: {
    original: string;
    corrected: string;
    explanation: string;
  };
}
