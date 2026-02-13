const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

export const DEFAULT_SUMMARY_MODELS = [
  'llama-3.3-70b-versatile',
  'mistral-saba-24b',
  'llama-3.1-8b-instant',
  'gemma2-9b-it'
];

export const DEFAULT_QUIZ_MODELS = [
  'llama-3.3-70b-versatile',
  'mistral-saba-24b',
  'llama-3.1-8b-instant',
  'gemma2-9b-it'
];

const CACHE_TTL_MS = 1000 * 60 * 60 * 6;
const responseCache = new Map();

const SUPPORTED_LANGUAGES = new Set(['fr', 'en', 'es', 'de']);
export const LANGUAGE_NAMES = {
  fr: 'French',
  en: 'English',
  es: 'Spanish',
  de: 'German'
};

export const DIFFICULTY_GUIDANCE = {
  easy: 'Use simple language, short sentences, and briefly explain technical terms.',
  medium: 'Use clear academic language with balanced detail.',
  hard: 'Use advanced, technical language with nuance and precision.'
};

export const SUMMARY_FORMAT_GUIDANCE = {
  structured: `Use Markdown and follow this structure:
## Introduction
[Brief overview]

### Key Points
- [Point 1]
- [Point 2]
- [Point 3]

### Core Concepts
[Explain the main concepts]

### Practical Applications
[Examples or use cases]

## Conclusion
[Short synthesis]

EMOJI RULES:
- Add one relevant emoji at the start of each heading line.
- Add one relevant emoji at the start of each bullet.
- Keep emojis relevant and not excessive.`,
  bullet: `Return only a concise bullet list (8-12 bullets).
Use '-' for bullets. No headings, no numbering.
Start each bullet with a relevant emoji.`,
  detailed: `Use Markdown with clear sections and provide extra detail.
Include definitions of key terms and at least one concrete example.
Suggested sections: Introduction, Key Concepts, Definitions, Examples, Applications, Conclusion.
Add one relevant emoji at the start of each section heading and bullet.`
};

export function parseModelList(value, fallback) {
  if (!value || typeof value !== 'string') return fallback;
  const models = value
    .split(',')
    .map((model) => model.trim())
    .filter(Boolean);
  return models.length ? models : fallback;
}

export function normalizeLanguage(value) {
  if (typeof value === 'string' && SUPPORTED_LANGUAGES.has(value)) return value;
  return 'fr';
}

export function normalizeDifficulty(value) {
  if (value === 'easy' || value === 'hard') return value;
  return 'medium';
}

export function normalizeSummaryFormat(value) {
  if (value === 'bullet' || value === 'detailed') return value;
  return 'structured';
}

export function jsonResponse(status, payload, headers = {}) {
  const body = typeof payload === 'string' ? payload : JSON.stringify(payload);
  return new Response(body, {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...headers
    }
  });
}

export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

function isRateLimitError(message, status) {
  if (status === 429) return true;
  return /rate limit|rate_limit|tpm|tokens per minute|tokens per day|tpd|429/i.test(message || '');
}

function isModelNotFoundError(message) {
  return /model.*not.*found|model_not_found|invalid.*model/i.test(message || '');
}

async function callGroq(apiKey, messages, model) {
  const response = await fetch(GROQ_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      messages
    })
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => response.statusText);
    const error = new Error(errText || `Groq error ${response.status}`);
    error.status = response.status;
    error.body = errText;
    throw error;
  }

  const json = await response.json();
  return json?.choices?.[0]?.message?.content || '';
}

async function callGroqWithFallback(apiKey, messages, models) {
  let lastError;
  for (let i = 0; i < models.length; i += 1) {
    const model = models[i];
    try {
      const content = await callGroq(apiKey, messages, model);
      return { content, model };
    } catch (error) {
      const message = String(error?.body || error?.message || '');
      const status = error?.status;
      const shouldFallback = isRateLimitError(message, status) || isModelNotFoundError(message);
      lastError = error;
      if (!shouldFallback || i === models.length - 1) {
        throw error;
      }
    }
  }
  throw lastError || new Error('Groq fallback failed');
}

async function callPollinationsText(messages) {
  const response = await fetch('https://text.pollinations.ai/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages,
      model: 'openai'
    })
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => response.statusText);
    throw new Error(errText || `Pollinations error ${response.status}`);
  }

  return response.text();
}

async function callWithFallback(apiKey, messages, models) {
  try {
    const { content, model } = await callGroqWithFallback(apiKey, messages, models);
    return { content, provider: 'groq', model };
  } catch (error) {
    const message = String(error?.body || error?.message || '');
    const status = error?.status;
    if (!isRateLimitError(message, status)) {
      throw error;
    }
    const content = await callPollinationsText(messages);
    return { content, provider: 'pollinations', model: 'openai' };
  }
}

export async function callWithRetry(apiKey, messages, models, options = {}) {
  const { maxAttempts = 2 } = options;
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await callWithFallback(apiKey, messages, models);
    } catch (error) {
      lastError = error;
      if (attempt === maxAttempts) throw error;
    }
  }
  throw lastError || new Error('AI call failed');
}

function stripCodeFences(raw) {
  return String(raw || '')
    .replace(/```(?:json)?/gi, '')
    .replace(/```/g, '')
    .trim();
}

function quoteUnquotedKeys(text) {
  let result = '';
  let inString = false;
  let escaped = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];

    if (inString) {
      result += char;
      if (escaped) {
        escaped = false;
      } else if (char === '\\') {
        escaped = true;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }

    if (char === '"') {
      inString = true;
      result += char;
      continue;
    }

    if (char === '{' || char === ',') {
      result += char;

      let j = i + 1;
      while (j < text.length && /\s/.test(text[j])) j += 1;
      result += text.slice(i + 1, j);

      const keyStart = j;
      if (/[A-Za-z_]/.test(text[keyStart] || '')) {
        j += 1;
        while (j < text.length && /[A-Za-z0-9_]/.test(text[j])) j += 1;
        const key = text.slice(keyStart, j);

        let k = j;
        while (k < text.length && /\s/.test(text[k])) k += 1;

        if (text[k] === ':') {
          result += `"${key}"`;
          result += text.slice(j, k);
          result += ':';
          i = k;
          continue;
        }

        result += text.slice(keyStart, j);
        i = j - 1;
        continue;
      }

      i = j - 1;
      continue;
    }

    result += char;
  }

  return result;
}

function repairJsonString(raw) {
  let text = String(raw || '').trim();
  if (!text) return text;

  text = text
    .replace(/^\uFEFF/, '')
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'");

  text = text.replace(/\/\/[^\n\r]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');

  text = text
    .replace(/:\s*True\b/g, ': true')
    .replace(/:\s*False\b/g, ': false')
    .replace(/:\s*None\b/g, ': null');

  text = text.replace(/([{,]\s*)'([^'\\]*(?:\\.[^'\\]*)*)'\s*:/g, '$1"$2":');
  text = text.replace(/:\s*'([^'\\]*(?:\\.[^'\\]*)*)'/g, ': "$1"');
  text = text.replace(/([\[,]\s*)'([^'\\]*(?:\\.[^'\\]*)*)'\s*(?=[,\]])/g, '$1"$2"');

  text = quoteUnquotedKeys(text);
  text = text.replace(/,\s*([}\]])/g, '$1');

  return text;
}

function tryParseJson(raw) {
  if (!raw) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;

  const candidates = [trimmed, trimmed.replace(/,\s*([}\]])/g, '$1'), repairJsonString(trimmed)];
  for (const candidate of candidates) {
    if (!candidate) continue;
    try {
      return JSON.parse(candidate);
    } catch {
      // continue
    }
  }
  return null;
}

function extractBalancedJson(text) {
  let start = -1;
  const stack = [];
  let inString = false;
  let escaped = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];

    if (inString) {
      if (escaped) {
        escaped = false;
        continue;
      }
      if (char === '\\') {
        escaped = true;
        continue;
      }
      if (char === '"') inString = false;
      continue;
    }

    if (char === '"') {
      inString = true;
      continue;
    }

    if (char === '{' || char === '[') {
      if (start === -1) start = i;
      stack.push(char);
      continue;
    }

    if (char === '}' || char === ']') {
      if (!stack.length) continue;
      const last = stack[stack.length - 1];
      if ((char === '}' && last === '{') || (char === ']' && last === '[')) {
        stack.pop();
        if (!stack.length && start !== -1) {
          return text.slice(start, i + 1);
        }
      } else {
        stack.length = 0;
        start = -1;
      }
    }
  }

  return '';
}

function extractJsonPayload(raw) {
  const cleaned = stripCodeFences(raw);
  if (!cleaned) return '';

  const extracted = extractBalancedJson(cleaned);
  if (extracted) return extracted;

  const firstArray = cleaned.indexOf('[');
  const lastArray = cleaned.lastIndexOf(']');
  if (firstArray !== -1 && lastArray !== -1 && lastArray > firstArray) {
    return cleaned.slice(firstArray, lastArray + 1);
  }

  const firstObj = cleaned.indexOf('{');
  const lastObj = cleaned.lastIndexOf('}');
  if (firstObj !== -1 && lastObj !== -1 && lastObj > firstObj) {
    return cleaned.slice(firstObj, lastObj + 1);
  }

  return '';
}

function extractQuestions(parsed) {
  if (Array.isArray(parsed)) return parsed;
  if (parsed && Array.isArray(parsed.questions)) return parsed.questions;
  return null;
}

export function parseQuestionsFromContent(content) {
  const cleaned = stripCodeFences(content || '');
  const direct = tryParseJson(cleaned);
  const directQuestions = extractQuestions(direct);
  if (directQuestions) return directQuestions;

  const payload = extractJsonPayload(cleaned);
  if (payload && payload !== cleaned) {
    const parsed = tryParseJson(payload);
    const questions = extractQuestions(parsed);
    if (questions) return questions;
  }

  return null;
}

function extractOutline(parsed) {
  if (parsed && Array.isArray(parsed.sections)) return parsed;
  return null;
}

export function parseOutlineFromContent(content) {
  const cleaned = stripCodeFences(content || '');
  const direct = tryParseJson(cleaned);
  const directOutline = extractOutline(direct);
  if (directOutline) return directOutline;

  const payload = extractJsonPayload(cleaned);
  if (payload && payload !== cleaned) {
    const parsed = tryParseJson(payload);
    const outline = extractOutline(parsed);
    if (outline) return outline;
  }

  return null;
}

export function normalizeQuestions(rawQuestions) {
  if (!Array.isArray(rawQuestions)) return [];

  return rawQuestions
    .map((raw, index) => {
      const source = raw && typeof raw === 'object' ? raw : {};
      const type = source.type === 'truefalse' ? 'truefalse' : 'qcm';
      const id =
        typeof source.id === 'string' && source.id.trim() ? source.id.trim() : String(index + 1);
      const question = typeof source.question === 'string' ? source.question.trim() : '';
      const explanation =
        typeof source.explanation === 'string' ? source.explanation.trim() : '';

      let options = Array.isArray(source.options) ? source.options.map(String) : undefined;
      if (type === 'qcm') {
        options = Array.isArray(options)
          ? options.map((opt) => String(opt).trim()).filter(Boolean)
          : [];
        if (!options.length) options = undefined;
      } else {
        options = undefined;
      }

      let correctAnswer = source.correctAnswer;
      if (type === 'qcm') {
        const indexValue = Number(correctAnswer);
        correctAnswer = Number.isFinite(indexValue) ? indexValue : 0;
      } else {
        if (typeof correctAnswer !== 'boolean') {
          if (typeof correctAnswer === 'string') {
            const normalized = correctAnswer.trim().toLowerCase();
            if (normalized === 'true' || normalized === 'vrai') correctAnswer = true;
            if (normalized === 'false' || normalized === 'faux') correctAnswer = false;
          }
          if (typeof correctAnswer !== 'boolean') correctAnswer = false;
        }
      }

      return {
        id,
        type,
        question,
        options: type === 'qcm' ? options : undefined,
        correctAnswer,
        explanation
      };
    })
    .filter((q) => {
      if (!q.question) return false;
      if (q.type === 'truefalse') return true;
      return Array.isArray(q.options) && q.options.length > 0;
    });
}

function isOutlineValid(outline) {
  if (!outline || typeof outline !== 'object') return false;
  if (!Array.isArray(outline.sections)) return false;
  if (outline.sections.length < 3 || outline.sections.length > 12) return false;
  for (const section of outline.sections) {
    if (!section || typeof section !== 'object') return false;
    if (typeof section.id !== 'string' || !section.id.trim()) return false;
    if (typeof section.title !== 'string' || !section.title.trim()) return false;
    if (section.summary != null && typeof section.summary !== 'string') return false;
    if (section.keywords != null && !Array.isArray(section.keywords)) return false;
  }
  return true;
}

async function toStableHash(value) {
  const data = new TextEncoder().encode(String(value));
  const digest = await crypto.subtle.digest('SHA-256', data);
  const bytes = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < bytes.length; i += 1) hex += bytes[i].toString(16).padStart(2, '0');
  return hex;
}

function getCache(key) {
  const entry = responseCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt < Date.now()) {
    responseCache.delete(key);
    return null;
  }
  return entry.value;
}

function setCache(key, value) {
  responseCache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}

export async function generateOutline(apiKey, { text, languageName, difficulty, models, requestId }) {
  const outlineSystem = 'You create structured educational outlines. Return ONLY strict JSON.';
  const outlineUser = `
OUTPUT FORMAT (strict JSON only):
{
  "sections": [
    {
      "id": "1",
      "title": "Short title",
      "summary": "1-2 sentences",
      "keywords": ["keyword1", "keyword2"]
    }
  ]
}

RULES:
- Language: ${languageName}
- Difficulty: ${difficulty}
- 3 to 8 sections.
- Titles must be short and concrete.
- Use only the source text.
- No markdown, no extra text.

SOURCE TEXT:
${text}
`;

  const outlineResult = await callWithRetry(
    apiKey,
    [
      { role: 'system', content: outlineSystem },
      { role: 'user', content: outlineUser }
    ],
    models,
    { requestId, stage: 'outline' }
  );

  const parsedOutline = parseOutlineFromContent(outlineResult.content);
  if (isOutlineValid(parsedOutline)) return parsedOutline;

  const retrySystem = 'Return ONLY valid JSON that matches the required schema.';
  const retryUser = `
Fix the outline and return only valid JSON with "sections".
Schema: { "sections": [{ "id": "1", "title": "Short title", "summary": "1-2 sentences", "keywords": ["keyword1"] }] }
Language: ${languageName}
Difficulty: ${difficulty}
Source text:
${text}
`;

  const retryResult = await callWithRetry(
    apiKey,
    [
      { role: 'system', content: retrySystem },
      { role: 'user', content: retryUser }
    ],
    models,
    { requestId, stage: 'outline.retry' }
  );

  const retryParsed = parseOutlineFromContent(retryResult.content);
  if (isOutlineValid(retryParsed)) return retryParsed;
  return null;
}

export async function getOrCreateOutline(apiKey, { text, language, difficulty, title }, models) {
  const outlineCacheKey = `outline:${await toStableHash(JSON.stringify({ text, language, difficulty, title }))}`;
  const cached = getCache(outlineCacheKey);
  if (cached) return cached;

  const requestId = outlineCacheKey.slice(0, 18);
  const languageName = LANGUAGE_NAMES[language] || 'French';
  const outline = await generateOutline(apiKey, { text, languageName, difficulty, models, requestId });
  if (outline) setCache(outlineCacheKey, outline);
  return outline;
}

export async function generateSummary(apiKey, { text, language, difficulty, title, summaryFormat }, models) {
  const summaryCacheKey = `summary:${await toStableHash(JSON.stringify({ text, language, difficulty, title, summaryFormat }))}`;
  const cached = getCache(summaryCacheKey);
  if (cached) return cached;

  const requestId = summaryCacheKey.slice(0, 18);
  const languageName = LANGUAGE_NAMES[language] || 'French';
  const outline = await getOrCreateOutline(apiKey, { text, language, difficulty, title }, models);

  const systemPrompt =
    'You are an expert educational assistant. Summarize the provided text clearly and accurately.';
  const formatGuidance = SUMMARY_FORMAT_GUIDANCE[summaryFormat] || SUMMARY_FORMAT_GUIDANCE.structured;
  const difficultyGuidance = DIFFICULTY_GUIDANCE[difficulty] || DIFFICULTY_GUIDANCE.medium;
  const titleLine = title ? `COURSE TITLE: ${title}\n` : '';
  const outlineBlock = outline ? `OUTLINE (JSON):\n${JSON.stringify(outline)}\n` : '';

  const userPrompt = `
OUTPUT LANGUAGE: ${languageName}
DIFFICULTY: ${difficulty}
GUIDANCE: ${difficultyGuidance}

FORMAT:
${formatGuidance}

${titleLine}${outlineBlock}SOURCE TEXT:
${text}
`;

  const { content } = await callWithRetry(
    apiKey,
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ],
    models,
    { requestId, stage: 'summary' }
  );

  setCache(summaryCacheKey, content);
  return content;
}

export async function generateQuiz(apiKey, { text, language, difficulty, numberOfQuestions }, summaryModels, quizModels) {
  const quizCacheKey = `quiz:${await toStableHash(JSON.stringify({ text, language, difficulty, numberOfQuestions }))}`;
  const cached = getCache(quizCacheKey);
  if (cached) return cached;

  const requestId = quizCacheKey.slice(0, 18);
  const languageName = LANGUAGE_NAMES[language] || 'French';

  const outline = await getOrCreateOutline(apiKey, { text, language, difficulty, title: '' }, summaryModels);
  const outlineBlock = outline ? `OUTLINE (JSON):\n${JSON.stringify(outline)}\n` : '';

  const systemPrompt = 'You are an educational quiz generator. Return ONLY valid JSON. No markdown or extra text.';
  const userPrompt = `
TASK:
Generate ${numberOfQuestions} quiz questions from the source text.

OUTPUT FORMAT (strict JSON, no markdown):
{
  "questions": [
    {
      "id": "1",
      "type": "qcm",
      "question": "string",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": 0,
      "explanation": "string"
    }
  ]
}

RULES:
- Output ONLY the JSON object above.
- Use double quotes for all strings. Do NOT use single quotes.
- Language: ${languageName}
- Difficulty: ${difficulty}
- Use only information from the source text.
- Provide exactly ${numberOfQuestions} questions.
- For type "truefalse", omit "options" and set "correctAnswer" to true or false.
- Distribute questions across the outline sections when possible.

${outlineBlock}SOURCE TEXT:
${text}
`;

  const result = await callWithRetry(
    apiKey,
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ],
    quizModels,
    { requestId, stage: 'quiz' }
  );

  let rawQuestions = parseQuestionsFromContent(result.content);
  if (!rawQuestions) {
    const retrySystem = 'Return ONLY valid JSON that matches the required schema.';
    const retryUser = `
Fix the quiz JSON. Return only:
{ "questions": [{ "id": "1", "type": "qcm", "question": "string", "options": ["A","B"], "correctAnswer": 0, "explanation": "string" }] }
Language: ${languageName}
Difficulty: ${difficulty}
Questions count: ${numberOfQuestions}
Source text:
${text}
`;
    const retry = await callWithRetry(
      apiKey,
      [
        { role: 'system', content: retrySystem },
        { role: 'user', content: retryUser }
      ],
      quizModels,
      { requestId, stage: 'quiz.retry' }
    );
    rawQuestions = parseQuestionsFromContent(retry.content);
  }

  if (!rawQuestions) throw new Error('Invalid JSON from model');
  const questions = normalizeQuestions(rawQuestions);
  if (!questions.length) throw new Error('Empty or invalid quiz data from model');

  setCache(quizCacheKey, questions);
  return questions;
}

