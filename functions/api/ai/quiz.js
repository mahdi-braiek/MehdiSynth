import {
  DEFAULT_SUMMARY_MODELS,
  DEFAULT_QUIZ_MODELS,
  parseModelList,
  normalizeLanguage,
  normalizeDifficulty,
  readJson,
  jsonResponse,
  generateQuiz
} from '../../_shared/ai.js';

export async function onRequestPost(context) {
  const apiKey = context.env?.GROQ_API_KEY;
  if (!apiKey) return jsonResponse(500, { error: 'GROQ_API_KEY not configured' });

  const body = await readJson(context.request);
  const text = typeof body.text === 'string' ? body.text : '';
  if (!text.trim()) return jsonResponse(400, { error: 'Missing "text"' });

  const language = normalizeLanguage(body.language);
  const difficulty = normalizeDifficulty(body.difficulty);

  const numberOfQuestions = Number(body.numberOfQuestions || 3);
  const count = Number.isFinite(numberOfQuestions) && numberOfQuestions > 0
    ? Math.min(Math.max(Math.round(numberOfQuestions), 1), 10)
    : 3;

  const summaryModels = parseModelList(context.env?.GROQ_SUMMARY_MODELS, DEFAULT_SUMMARY_MODELS);
  const quizModels = parseModelList(context.env?.GROQ_QUIZ_MODELS, DEFAULT_QUIZ_MODELS);

  try {
    const questions = await generateQuiz(
      apiKey,
      { text, language, difficulty, numberOfQuestions: count },
      summaryModels,
      quizModels
    );
    return jsonResponse(200, { questions });
  } catch (error) {
    const status = Number(error?.status) || 500;
    const message = String(error?.body || error?.message || error);
    return jsonResponse(status, { error: message });
  }
}

