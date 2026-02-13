import {
  DEFAULT_SUMMARY_MODELS,
  parseModelList,
  normalizeLanguage,
  normalizeDifficulty,
  normalizeSummaryFormat,
  readJson,
  jsonResponse,
  generateSummary
} from '../../_shared/ai.js';

export async function onRequestPost(context) {
  const apiKey = context.env?.GROQ_API_KEY;
  if (!apiKey) return jsonResponse(500, { error: 'GROQ_API_KEY not configured' });

  const body = await readJson(context.request);
  const text = typeof body.text === 'string' ? body.text : '';
  if (!text.trim()) return jsonResponse(400, { error: 'Missing "text"' });

  const language = normalizeLanguage(body.language);
  const difficulty = normalizeDifficulty(body.difficulty);
  const summaryFormat = normalizeSummaryFormat(body.summaryFormat);
  const title = typeof body.title === 'string' ? body.title.trim() : '';

  const models = parseModelList(context.env?.GROQ_SUMMARY_MODELS, DEFAULT_SUMMARY_MODELS);

  try {
    const summary = await generateSummary(
      apiKey,
      { text, language, difficulty, title, summaryFormat },
      models
    );
    return jsonResponse(200, { summary });
  } catch (error) {
    const status = Number(error?.status) || 500;
    const message = String(error?.body || error?.message || error);
    return jsonResponse(status, { error: message });
  }
}

