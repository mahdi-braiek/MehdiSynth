import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import type { Course, Quiz, QuizAttempt, Language, Difficulty, SummaryFormat } from '@/types';
import { mockCourses, mockQuizzes } from '@/data/mockData';

const clampQuestionCount = (value: number) => Math.min(20, Math.max(10, Math.round(value)));

interface AppContextType {
  courses: Course[];
  quizzes: Quiz[];
  quizAttempts: QuizAttempt[];
  language: Language;
  difficulty: Difficulty;
  summaryFormat: SummaryFormat;
  quizQuestionCount: number;
  setLanguage: (lang: Language) => void;
  setDifficulty: (diff: Difficulty) => void;
  setSummaryFormat: (format: SummaryFormat) => void;
  setQuizQuestionCount: (count: number) => void;
  addCourse: (course: Omit<Course, 'id' | 'createdAt' | 'updatedAt'>) => void;
  deleteCourse: (id: string) => void;
  updateCourseSummary: (id: string, summary: string) => void;
  addQuiz: (quiz: Omit<Quiz, 'id' | 'createdAt'>) => void;
  addQuizAttempt: (attempt: Omit<QuizAttempt, 'id' | 'completedAt'>) => void;
  getCourseById: (id: string) => Course | undefined;
  getQuizByCourseId: (courseId: string) => Quiz | undefined;
  getQuizById: (id: string) => Quiz | undefined;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [courses, setCourses] = useState<Course[]>(() => {
    const saved = localStorage.getItem('edusynth_courses');
    return saved ? JSON.parse(saved) : mockCourses;
  });

  const [quizzes, setQuizzes] = useState<Quiz[]>(() => {
    const saved = localStorage.getItem('edusynth_quizzes');
    return saved ? JSON.parse(saved) : mockQuizzes;
  });

  const [quizAttempts, setQuizAttempts] = useState<QuizAttempt[]>(() => {
    const saved = localStorage.getItem('edusynth_attempts');
    return saved ? JSON.parse(saved) : [];
  });

  const [language, setLanguage] = useState<Language>('fr');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [summaryFormat, setSummaryFormat] = useState<SummaryFormat>('structured');
  const [quizQuestionCount, setQuizQuestionCountState] = useState<number>(() => {
    const saved = localStorage.getItem('edusynth_quiz_question_count');
    if (!saved) return 10;
    const parsed = Number(saved);
    if (!Number.isFinite(parsed)) return 10;
    return clampQuestionCount(parsed);
  });

  useEffect(() => {
    localStorage.setItem('edusynth_courses', JSON.stringify(courses));
  }, [courses]);

  useEffect(() => {
    localStorage.setItem('edusynth_quizzes', JSON.stringify(quizzes));
  }, [quizzes]);

  useEffect(() => {
    localStorage.setItem('edusynth_attempts', JSON.stringify(quizAttempts));
  }, [quizAttempts]);

  useEffect(() => {
    localStorage.setItem('edusynth_quiz_question_count', String(quizQuestionCount));
  }, [quizQuestionCount]);

  const addCourse = useCallback((course: Omit<Course, 'id' | 'createdAt' | 'updatedAt'>) => {
    const newCourse: Course = {
      ...course,
      id: Date.now().toString(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    setCourses((prev) => [newCourse, ...prev]);
  }, []);

  const deleteCourse = useCallback((id: string) => {
    setCourses((prev) => prev.filter((course) => course.id !== id));
    // Also cleanup related quizzes
    setQuizzes((prev) => prev.filter((quiz) => quiz.courseId !== id));
  }, []);

  const updateCourseSummary = useCallback((id: string, summary: string) => {
    setCourses((prev) =>
      prev.map((course) =>
        course.id === id
          ? {
              ...course,
              summary,
              updatedAt: new Date(),
            }
          : course
      )
    );
  }, []);

  const addQuiz = useCallback((quiz: Omit<Quiz, 'id' | 'createdAt'>) => {
    const newQuiz: Quiz = {
      ...quiz,
      id: Date.now().toString(),
      createdAt: new Date(),
    };
    // Replace any existing quiz for this course
    setQuizzes((prev) => [...prev.filter(q => q.courseId !== quiz.courseId), newQuiz]);
  }, []);

  const addQuizAttempt = useCallback((attempt: Omit<QuizAttempt, 'id' | 'completedAt'>) => {
    const newAttempt: QuizAttempt = {
      ...attempt,
      id: Date.now().toString(),
      completedAt: new Date(),
    };
    setQuizAttempts((prev) => [...prev, newAttempt]);
  }, []);

  const setQuizQuestionCount = useCallback((value: number) => {
    setQuizQuestionCountState(clampQuestionCount(value));
  }, []);

  const getCourseById = useCallback((id: string) => {
    return courses.find((c) => c.id === id);
  }, [courses]);

  const getQuizByCourseId = useCallback((courseId: string) => {
    return quizzes.find((q) => q.courseId === courseId);
  }, [quizzes]);

  const getQuizById = useCallback((id: string) => {
    return quizzes.find((q) => q.id === id);
  }, [quizzes]);

  return (
    <AppContext.Provider
      value={{
        courses,
        quizzes,
        quizAttempts,
        language,
        difficulty,
        summaryFormat,
        quizQuestionCount,
        setLanguage,
        setDifficulty,
        setSummaryFormat,
        setQuizQuestionCount,
        addCourse,
        deleteCourse,
        updateCourseSummary,
        addQuiz,
        addQuizAttempt,
        getCourseById,
        getQuizByCourseId,
        getQuizById,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
