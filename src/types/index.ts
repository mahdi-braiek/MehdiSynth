export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: Date;
}

export interface Course {
  id: string;
  userId: string;
  title: string;
  type: 'pdf' | 'text' | 'video' | 'image';
  originalContent: string;
  summary?: string;
  videoSummary?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Quiz {
  id: string;
  courseId: string;
  questions: Question[];
  createdAt: Date;
}

export interface Question {
  id: string;
  type: 'qcm' | 'truefalse';
  question: string;
  options?: string[];
  correctAnswer: string | number | boolean;
  explanation: string;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  userId: string;
  score: number;
  totalQuestions: number;
  answers: Record<string, string | boolean>;
  completedAt: Date;
}

export interface UserStats {
  totalCourses: number;
  totalQuizzes: number;
  averageScore: number;
  studyTime: number;
}

export type Language = 'fr' | 'en' | 'es' | 'de';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type SummaryFormat = 'structured' | 'bullet' | 'detailed';
