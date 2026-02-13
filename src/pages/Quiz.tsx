import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  ArrowLeft,
  CheckCircle,
  XCircle,
  HelpCircle,
  Timer,
  Trophy,
  RotateCcw,
  Eye,
  BookOpen,
} from 'lucide-react';

export default function Quiz() {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const { getQuizByCourseId, getCourseById, addQuizAttempt } = useApp();

  const course = courseId ? getCourseById(courseId) : undefined;
  const quiz = courseId ? getQuizByCourseId(courseId) : undefined;

  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | boolean>>({});
  const [showResults, setShowResults] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [timerStarted, setTimerStarted] = useState(false);

  useEffect(() => {
    if (quiz && !showResults) {
      setTimeLeft(quiz.questions.length * 60); // 1 minute per question
      setTimerStarted(true);
    }
  }, [quiz, showResults]);

  useEffect(() => {
    if (!timerStarted || showResults) {
      return;
    }
    if (timeLeft > 0) {
      const timer = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
      return () => clearInterval(timer);
    } else if (timeLeft === 0 && quiz) {
      handleFinish();
    }
  }, [timeLeft, showResults, quiz, timerStarted]);

  if (!course || !quiz) {
    return (
      <div className="min-h-screen bg-slate-50 pt-24 pb-12 flex items-center justify-center">
        <div className="text-center">
          <HelpCircle className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-slate-900 mb-2">QCM non trouvé</h2>
          <p className="text-slate-600 mb-4">Le QCM demandé n'existe pas encore.</p>
          <Link to="/history">
            <Button>Retour à l'historique</Button>
          </Link>
        </div>
      </div>
    );
  }

  const handleAnswer = (answer: string | boolean) => {
    setAnswers((prev) => ({
      ...prev,
      [quiz.questions[currentQuestion].id]: answer,
    }));
    setShowExplanation(true);
  };

  const handleNext = () => {
    if (currentQuestion < quiz.questions.length - 1) {
      setCurrentQuestion((prev) => prev + 1);
      setShowExplanation(false);
    } else {
      handleFinish();
    }
  };

  const handleFinish = () => {
    setShowResults(true);

    // Calculate score
    let correct = 0;
    quiz.questions.forEach((q) => {
      const answer = answers[q.id];
      let isCorrect = false;

      if (q.type === 'qcm' && q.options) {
        // Support both numeric index and string answer formats
        if (typeof q.correctAnswer === 'number') {
          // New format: correctAnswer is an index
          isCorrect = answer === q.options[q.correctAnswer];
        } else {
          // Old format: correctAnswer is a string
          isCorrect = answer === q.correctAnswer;
        }
      } else {
        // For true/false questions
        isCorrect = answer === q.correctAnswer;
      }

      if (isCorrect) {
        correct++;
      }
    });

    // Save attempt
    addQuizAttempt({
      quizId: quiz.id,
      userId: '1',
      score: correct,
      totalQuestions: quiz.questions.length,
      answers,
    });
  };

  const calculateScore = () => {
    let correct = 0;
    quiz.questions.forEach((q) => {
      const answer = answers[q.id];
      let isCorrect = false;

      if (q.type === 'qcm' && q.options) {
        // Support both numeric index and string answer formats
        if (typeof q.correctAnswer === 'number') {
          // New format: correctAnswer is an index
          isCorrect = answer === q.options[q.correctAnswer];
        } else {
          // Old format: correctAnswer is a string
          isCorrect = answer === q.correctAnswer;
        }
      } else {
        // For true/false questions
        isCorrect = answer === q.correctAnswer;
      }

      if (isCorrect) {
        correct++;
      }
    });
    return correct;
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const question = quiz.questions[currentQuestion];
  const isAnswered = answers[question.id] !== undefined;

  const checkCurrentAnswer = () => {
    const answer = answers[question.id];
    if (question.type === 'qcm' && question.options) {
      // Support both numeric index and string answer formats
      if (typeof question.correctAnswer === 'number') {
        // New format: correctAnswer is an index
        return answer === question.options[question.correctAnswer];
      } else {
        // Old format: correctAnswer is a string
        return answer === question.correctAnswer;
      }
    }
    return answer === question.correctAnswer;
  };

  const isCorrect = checkCurrentAnswer();

  if (showResults) {
    const score = calculateScore();
    const percentage = Math.round((score / quiz.questions.length) * 100);

    return (
      <div className="min-h-screen bg-slate-50 pt-24 pb-12">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
          >
            <Card className="text-center p-8">
              <div className="w-20 h-20 bg-gradient-to-br from-teal-500 to-cyan-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-xl shadow-teal-500/20">
                <Trophy className="w-10 h-10 text-white" />
              </div>

              <h2 className="text-3xl font-bold text-slate-900 mb-2">Quiz terminé !</h2>
              <p className="text-slate-600 mb-6">Voici vos résultats</p>

              <div className="text-5xl font-bold bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent mb-2">
                {percentage}%
              </div>
              <p className="text-lg text-slate-600 mb-8">
                {score} / {quiz.questions.length} bonnes réponses
              </p>

              <div className="space-y-4 mb-8">
                {quiz.questions.map((q, index) => {
                  const userAnswer = answers[q.id];
                  let correct = false;
                  if (q.type === 'qcm' && q.options) {
                    // Support both numeric index and string answer formats
                    if (typeof q.correctAnswer === 'number') {
                      // New format: correctAnswer is an index
                      correct = userAnswer === q.options[q.correctAnswer];
                    } else {
                      // Old format: correctAnswer is a string
                      correct = userAnswer === q.correctAnswer;
                    }
                  } else {
                    correct = userAnswer === q.correctAnswer;
                  }
                  return (
                    <div
                      key={q.id}
                      className={`flex items-center gap-4 p-4 rounded-lg ${correct ? 'bg-green-50' : 'bg-red-50'
                        }`}
                    >
                      {correct ? (
                        <CheckCircle className="w-6 h-6 text-green-600" />
                      ) : (
                        <XCircle className="w-6 h-6 text-red-600" />
                      )}
                      <div className="flex-1 text-left">
                        <p className="font-medium text-slate-900">Question {index + 1}</p>
                        <p className="text-sm text-slate-600">{q.question}</p>
                      </div>
                      <Badge className={correct ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}>
                        {correct ? 'Correct' : 'Incorrect'}
                      </Badge>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button onClick={() => window.location.reload()} variant="outline" className="rounded-xl">
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Recommencer
                </Button>
                <Link to={`/summary/${course.id}`}>
                  <Button variant="outline" className="rounded-xl">
                    <Eye className="w-4 h-4 mr-2" />
                    Voir le résumé
                  </Button>
                </Link>
                <Link to="/history">
                  <Button className="bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white shadow-lg shadow-teal-500/20 rounded-xl">
                    <BookOpen className="w-4 h-4 mr-2" />
                    Mes cours
                  </Button>
                </Link>
              </div>
            </Card>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pt-24 pb-12">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-6"
        >
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-4"
          >
            <ArrowLeft className="w-5 h-5" />
            Retour
          </button>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">QCM - {course.title}</h1>
              <p className="text-slate-600 mt-1">
                Question {currentQuestion + 1} sur {quiz.questions.length}
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-slate-600">
                <Timer className="w-5 h-5" />
                <span className="font-mono">{formatTime(timeLeft)}</span>
              </div>
            </div>
          </div>

          <div className="mt-4">
            <Progress
              value={((currentQuestion + 1) / quiz.questions.length) * 100}
              className="h-2"
            />
          </div>
        </motion.div>

        {/* Question */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentQuestion}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            <Card>
              <CardContent className="p-8">
                <Badge className="mb-4" variant={question.type === 'qcm' ? 'default' : 'secondary'}>
                  {question.type === 'qcm' ? 'QCM' : 'Vrai / Faux'}
                </Badge>

                <h2 className="text-xl font-semibold text-slate-900 mb-6">{question.question}</h2>

                {question.type === 'qcm' && question.options && (
                  <RadioGroup
                    value={answers[question.id] as string}
                    onValueChange={handleAnswer}
                    className="space-y-3"
                  >
                    {question.options.map((option, index) => (
                      <div
                        key={index}
                        className={`flex items-center gap-3 p-4 rounded-lg border-2 transition-all ${answers[question.id] === option
                          ? isCorrect
                            ? 'border-green-500 bg-green-50'
                            : 'border-red-500 bg-red-50'
                          : 'border-slate-200 hover:border-teal-300 hover:bg-teal-50/30'
                          }`}
                      >
                        <RadioGroupItem value={option} id={`option-${index}`} />
                        <label
                          htmlFor={`option-${index}`}
                          className="flex-1 cursor-pointer text-slate-700"
                        >
                          {option}
                        </label>
                        {answers[question.id] === option &&
                          (isCorrect ? (
                            <CheckCircle className="w-5 h-5 text-green-600" />
                          ) : (
                            <XCircle className="w-5 h-5 text-red-600" />
                          ))}
                      </div>
                    ))}
                  </RadioGroup>
                )}

                {question.type === 'truefalse' && (
                  <div className="space-y-3">
                    {[
                      { value: true, label: 'Vrai' },
                      { value: false, label: 'Faux' },
                    ].map((option) => {
                      const isSelected = answers[question.id] === option.value;
                      const isAnswerCorrect = option.value === question.correctAnswer;
                      return (
                        <button
                          key={option.label}
                          onClick={() => handleAnswer(option.value)}
                          className={`w-full flex items-center gap-3 p-4 rounded-lg border-2 transition-all ${isSelected
                            ? isAnswerCorrect
                              ? 'border-green-500 bg-green-50'
                              : 'border-red-500 bg-red-50'
                            : 'border-slate-200 hover:border-teal-300 hover:bg-teal-50/30'
                            }`}
                        >
                          <span className="flex-1 text-left text-slate-700">{option.label}</span>
                          {isSelected &&
                            (isAnswerCorrect ? (
                              <CheckCircle className="w-5 h-5 text-green-600" />
                            ) : (
                              <XCircle className="w-5 h-5 text-red-600" />
                            ))}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Explanation */}
                <AnimatePresence>
                  {showExplanation && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mt-6 p-4 bg-teal-50 border border-teal-100 rounded-xl"
                    >
                      <p className="font-semibold text-teal-900 mb-1">Explication :</p>
                      <p className="text-teal-700 text-sm leading-relaxed">{question.explanation}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </CardContent>
            </Card>
          </motion.div>
        </AnimatePresence>

        {/* Navigation */}
        <div className="mt-6 flex justify-between">
          <Button
            variant="outline"
            onClick={() => setCurrentQuestion((prev) => Math.max(0, prev - 1))}
            disabled={currentQuestion === 0}
          >
            Précédent
          </Button>

          <Button
            onClick={handleNext}
            disabled={!isAnswered}
            className="bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white shadow-lg shadow-teal-500/20 rounded-xl px-8"
          >
            {currentQuestion < quiz.questions.length - 1 ? 'Suivant' : 'Terminer'}
          </Button>
        </div>
      </div>
    </div>
  );
}
