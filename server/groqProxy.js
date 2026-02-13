import http from 'node:http';
import { URL } from 'node:url';
import crypto from 'node:crypto';
import { z } from 'zod';

const PORT = process.env.GROQ_PROXY_PORT || 8787;
const GROQ_API_KEY = process.env.GROQ_API_KEY || '';
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

const parseModelList = (value, fallback) => {
    if (!value || typeof value !== 'string') return fallback;
    const models = value
        .split(',')
        .map((model) => model.trim())
        .filter(Boolean);
    return models.length ? models : fallback;
};

const DEFAULT_SUMMARY_MODELS = [
    'llama-3.3-70b-versatile',
    'mistral-saba-24b',
    'llama-3.1-8b-instant',
    'gemma2-9b-it'
];

const DEFAULT_QUIZ_MODELS = [
    'llama-3.3-70b-versatile',
    'mistral-saba-24b',
    'llama-3.1-8b-instant',
    'gemma2-9b-it'
];

const SUMMARY_MODELS = parseModelList(process.env.GROQ_SUMMARY_MODELS, DEFAULT_SUMMARY_MODELS);
const QUIZ_MODELS = parseModelList(process.env.GROQ_QUIZ_MODELS, DEFAULT_QUIZ_MODELS);

const CACHE_TTL_MS = 1000 * 60 * 60 * 6;
const responseCache = new Map();

const OutlineSectionSchema = z.object({
    id: z.string().min(1),
    title: z.string().min(1),
    summary: z.string().optional(),
    keywords: z.array(z.string().min(1)).optional()
}).strict();

const OutlineSchema = z.object({
    sections: z.array(OutlineSectionSchema).min(3).max(12)
}).strict();

const QuizQuestionSchema = z.object({
    id: z.string().min(1),
    type: z.enum(['qcm', 'truefalse']),
    question: z.string().min(1),
    options: z.array(z.string().min(1)).optional(),
    correctAnswer: z.union([z.number(), z.boolean()]),
    explanation: z.string().optional()
}).strict();

const QuizSchema = z.object({
    questions: z.array(QuizQuestionSchema).min(1)
}).strict();

if (!GROQ_API_KEY) {
    console.warn('Missing GROQ_API_KEY. Set it in your environment before starting the server.');
}

function send(res, status, payload, headers = {}) {
    const body = typeof payload === 'string' ? payload : JSON.stringify(payload);
    res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        ...headers
    });
    res.end(body);
}

async function readJson(req) {
    return new Promise((resolve, reject) => {
        let data = '';
        req.on('data', chunk => (data += chunk));
        req.on('end', () => {
            try {
                resolve(JSON.parse(data || '{}'));
            } catch (error) {
                reject(error);
            }
        });
    });
}

async function callGroq(messages, model) {
    const response = await fetch(GROQ_API_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${GROQ_API_KEY}`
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

function isRateLimitError(message, status) {
  if (status === 429) return true;
  return /rate limit|rate_limit|tpm|tokens per minute|tokens per day|tpd|429/i.test(message || '');
}

function isModelNotFoundError(message) {
    return /model.*not.*found|model_not_found|invalid.*model/i.test(message || '');
}

async function callGroqWithFallback(messages, models) {
    let lastError;
    for (let i = 0; i < models.length; i += 1) {
        const model = models[i];
        try {
            const content = await callGroq(messages, model);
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

async function callWithFallback(messages, models) {
    try {
        const { content, model } = await callGroqWithFallback(messages, models);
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

function stripCodeFences(raw) {
    return raw
        .replace(/```(?:json)?/gi, '')
        .replace(/```/g, '')
        .trim();
}

const SUPPORTED_LANGUAGES = new Set(['fr', 'en', 'es', 'de']);
const LANGUAGE_NAMES = {
    fr: 'French',
    en: 'English',
    es: 'Spanish',
    de: 'German'
};

function normalizeLanguage(value) {
    if (typeof value !== 'string') return 'fr';
    const cleaned = value.trim().toLowerCase();
    return SUPPORTED_LANGUAGES.has(cleaned) ? cleaned : 'fr';
}

function normalizeDifficulty(value) {
    if (value === 'easy' || value === 'hard') return value;
    return 'medium';
}

function normalizeSummaryFormat(value) {
    if (value === 'bullet' || value === 'detailed') return value;
    return 'structured';
}

const DIFFICULTY_GUIDANCE = {
    easy: 'Use simple language, short sentences, and briefly explain technical terms.',
    medium: 'Use clear academic language with balanced detail.',
    hard: 'Use advanced, technical language with nuance and precision.'
};

const SUMMARY_FORMAT_GUIDANCE = {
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

function tryParseJson(raw) {
    if (!raw) return null;
    const trimmed = raw.trim();
    if (!trimmed) return null;

    const candidates = [
        trimmed,
        trimmed.replace(/,\s*([}\]])/g, '$1'),
        repairJsonString(trimmed)
    ];

    for (const candidate of candidates) {
        if (!candidate) continue;
        try {
            return JSON.parse(candidate);
        } catch {
            // continue trying
        }
    }

    return null;
}

function repairJsonString(raw) {
    let text = raw.trim();
    if (!text) return text;

    text = text
        .replace(/^\uFEFF/, '')
        .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
        .replace(/[\u2018\u2019\u201A\u201B]/g, "'");

    // Remove JS-style comments
    text = text.replace(/\/\/[^\n\r]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');

    // Normalize common non-JSON literals
    text = text
        .replace(/:\s*True\b/g, ': true')
        .replace(/:\s*False\b/g, ': false')
        .replace(/:\s*None\b/g, ': null');

    // Replace single-quoted keys
    text = text.replace(/([{,]\s*)'([^'\\]*(?:\\.[^'\\]*)*)'\s*:/g, '$1"$2":');

    // Replace single-quoted string values
    text = text.replace(/:\s*'([^'\\]*(?:\\.[^'\\]*)*)'/g, ': "$1"');
    text = text.replace(/([\[,]\s*)'([^'\\]*(?:\\.[^'\\]*)*)'\s*(?=[,\]])/g, '$1"$2"');

    // Quote unquoted keys (best-effort, string-aware)
    text = quoteUnquotedKeys(text);

    // Remove trailing commas
    text = text.replace(/,\s*([}\]])/g, '$1');

    return text;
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
            while (j < text.length && /\s/.test(text[j])) {
                j += 1;
            }
            result += text.slice(i + 1, j);

            const keyStart = j;
            if (/[A-Za-z_]/.test(text[keyStart] || '')) {
                j += 1;
                while (j < text.length && /[A-Za-z0-9_]/.test(text[j])) {
                    j += 1;
                }
                const key = text.slice(keyStart, j);

                let k = j;
                while (k < text.length && /\s/.test(text[k])) {
                    k += 1;
                }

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
            if (char === '"') {
                inString = false;
            }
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
                // Reset if mismatched braces are found
                stack.length = 0;
                start = -1;
            }
        }
    }

    return '';
}

function extractQuestions(parsed) {
    if (Array.isArray(parsed)) return parsed;
    if (parsed && Array.isArray(parsed.questions)) return parsed.questions;
    return null;
}

function parseQuestionsFromContent(content) {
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

function parseOutlineFromContent(content) {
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

function toStableHash(value) {
    return crypto.createHash('sha256').update(value).digest('hex');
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

function logAiEvent(requestId, stage, details) {
    const payload = {
        requestId,
        stage,
        ...details
    };
    console.log(JSON.stringify(payload));
}

async function callWithRetry(messages, models, options = {}) {
    const { maxAttempts = 2, requestId, stage } = options;
    let lastError;
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
        try {
            const result = await callWithFallback(messages, models);
            logAiEvent(requestId, stage, {
                provider: result.provider,
                model: result.model,
                attempt
            });
            return result;
        } catch (error) {
            lastError = error;
            logAiEvent(requestId, stage, {
                error: String(error?.message || error),
                attempt
            });
            if (attempt === maxAttempts) throw error;
        }
    }
    throw lastError || new Error('AI call failed');
}

function normalizeQuestions(rawQuestions) {
    if (!Array.isArray(rawQuestions)) return [];

    return rawQuestions
        .map((raw, index) => {
            const source = raw && typeof raw === 'object' ? raw : {};
            const type = source.type === 'truefalse' ? 'truefalse' : 'qcm';
            const id = typeof source.id === 'string' && source.id.trim()
                ? source.id.trim()
                : String(index + 1);
            const question = typeof source.question === 'string' ? source.question.trim() : '';
            const explanation = typeof source.explanation === 'string' ? source.explanation.trim() : '';

            let options = Array.isArray(source.options) ? source.options.map(String) : undefined;
            if (!options || options.length === 0) {
                const fallbackOptions =
                    (Array.isArray(source.choices) && source.choices) ||
                    (Array.isArray(source.answers) && source.answers) ||
                    (Array.isArray(source.propositions) && source.propositions);
                if (fallbackOptions) {
                    options = fallbackOptions.map(String);
                }
            }

            let correctAnswer = source.correctAnswer;

            if (type === 'qcm' && options && options.length) {
                if (typeof correctAnswer === 'string') {
                    const numeric = Number(correctAnswer);
                    if (Number.isInteger(numeric)) {
                        correctAnswer = numeric;
                    } else {
                        const normalized = correctAnswer.trim().toLowerCase();
                        const idx = options.findIndex(
                            (option) => option.trim().toLowerCase() === normalized
                        );
                        if (idx >= 0) correctAnswer = idx;
                    }
                }

                if (!Number.isInteger(correctAnswer)) {
                    correctAnswer = 0;
                }

                if (correctAnswer < 0 || correctAnswer >= options.length) {
                    correctAnswer = Math.max(0, Math.min(options.length - 1, correctAnswer));
                }
            }

            if (type === 'truefalse') {
                if (typeof correctAnswer !== 'boolean') {
                    if (typeof correctAnswer === 'string') {
                        const normalized = correctAnswer.trim().toLowerCase();
                        if (normalized === 'true' || normalized === 'vrai') correctAnswer = true;
                        if (normalized === 'false' || normalized === 'faux') correctAnswer = false;
                    }
                    if (typeof correctAnswer !== 'boolean') {
                        correctAnswer = false;
                    }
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

const server = http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://${req.headers.host}`);

    if (req.method === 'OPTIONS') {
        return send(res, 204, '');
    }

    if (req.method !== 'POST') {
        return send(res, 405, { error: 'Method not allowed' });
    }

    if (!GROQ_API_KEY) {
        return send(res, 500, { error: 'GROQ_API_KEY not configured' });
    }

    try {
        const body = await readJson(req);
        const language = normalizeLanguage(body.language);
        const languageName = LANGUAGE_NAMES[language] || 'French';
        const difficulty = normalizeDifficulty(body.difficulty);

        if (url.pathname === '/api/ai/summary') {
            const text = body.text || '';
            const summaryFormat = normalizeSummaryFormat(body.summaryFormat);
            const title = typeof body.title === 'string' ? body.title.trim() : '';
            const outlineCacheKey = `outline:${toStableHash(JSON.stringify({ text, language, difficulty, title }))}`;
            const summaryCacheKey = `summary:${toStableHash(JSON.stringify({ text, language, difficulty, title, summaryFormat }))}`;
            const requestId = summaryCacheKey.slice(0, 18);

            const cachedSummary = getCache(summaryCacheKey);
            if (cachedSummary) {
                logAiEvent(requestId, 'summary.cache', { hit: true });
                return send(res, 200, { summary: cachedSummary });
            }

            let outline = getCache(outlineCacheKey);
            if (!outline) {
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
                    [
                        { role: 'system', content: outlineSystem },
                        { role: 'user', content: outlineUser }
                    ],
                    SUMMARY_MODELS,
                    { requestId, stage: 'outline' }
                );

                const parsedOutline = parseOutlineFromContent(outlineResult.content);
                const outlineValidation = OutlineSchema.safeParse(parsedOutline);
                if (!outlineValidation.success) {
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
                        [
                            { role: 'system', content: retrySystem },
                            { role: 'user', content: retryUser }
                        ],
                        SUMMARY_MODELS,
                        { requestId, stage: 'outline.retry' }
                    );
                    const retryParsed = parseOutlineFromContent(retryResult.content);
                    const retryValidation = OutlineSchema.safeParse(retryParsed);
                    if (!retryValidation.success) {
                        return send(res, 502, { error: 'Invalid outline JSON from model' });
                    }
                    outline = retryValidation.data;
                } else {
                    outline = outlineValidation.data;
                }

                setCache(outlineCacheKey, outline);
            } else {
                logAiEvent(requestId, 'outline.cache', { hit: true });
            }

            const systemPrompt = 'You are an expert educational assistant. Summarize the provided text clearly and accurately.';
            const formatGuidance = SUMMARY_FORMAT_GUIDANCE[summaryFormat];
            const difficultyGuidance = DIFFICULTY_GUIDANCE[difficulty];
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

            const { content, provider, model } = await callWithRetry(
                [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt }
                ],
                SUMMARY_MODELS,
                { requestId, stage: 'summary' }
            );

            console.log(`Summary generated via ${provider} (${model})`);
            setCache(summaryCacheKey, content);
            return send(res, 200, { summary: content });
        }

        if (url.pathname === '/api/ai/quiz') {
            const text = body.text || '';
            const numberOfQuestions = Number(body.numberOfQuestions || 3);
            const outlineCacheKey = `outline:${toStableHash(JSON.stringify({ text, language, difficulty, title: '' }))}`;
            const quizCacheKey = `quiz:${toStableHash(JSON.stringify({ text, language, difficulty, numberOfQuestions }))}`;
            const requestId = quizCacheKey.slice(0, 18);

            const cachedQuiz = getCache(quizCacheKey);
            if (cachedQuiz) {
                logAiEvent(requestId, 'quiz.cache', { hit: true });
                return send(res, 200, { questions: cachedQuiz });
            }

            let outline = getCache(outlineCacheKey);
            if (!outline) {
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
                    [
                        { role: 'system', content: outlineSystem },
                        { role: 'user', content: outlineUser }
                    ],
                    SUMMARY_MODELS,
                    { requestId, stage: 'outline.for_quiz' }
                );

                const parsedOutline = parseOutlineFromContent(outlineResult.content);
                const outlineValidation = OutlineSchema.safeParse(parsedOutline);
                if (outlineValidation.success) {
                    outline = outlineValidation.data;
                    setCache(outlineCacheKey, outline);
                }
            }

            const systemPrompt = `You are an educational quiz generator. Return ONLY valid JSON. No markdown or extra text.`;
            const outlineBlock = outline ? `OUTLINE (JSON):\n${JSON.stringify(outline)}\n` : '';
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

            const { content, provider, model } = await callWithRetry(
                [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt }
                ],
                QUIZ_MODELS,
                { requestId, stage: 'quiz' }
            );

            console.log(`Quiz generated via ${provider} (${model})`);
            const rawQuestions = parseQuestionsFromContent(content);
            if (!rawQuestions) {
                return send(res, 502, { error: 'Invalid JSON from model' });
            }

            const questions = normalizeQuestions(rawQuestions);
            const quizValidation = QuizSchema.safeParse({ questions });
            if (!quizValidation.success) {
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
                const retryResult = await callWithRetry(
                    [
                        { role: 'system', content: retrySystem },
                        { role: 'user', content: retryUser }
                    ],
                    QUIZ_MODELS,
                    { requestId, stage: 'quiz.retry' }
                );
                const retryRaw = parseQuestionsFromContent(retryResult.content);
                if (!retryRaw) {
                    return send(res, 502, { error: 'Invalid JSON from model' });
                }
                const retryQuestions = normalizeQuestions(retryRaw);
                const retryValidation = QuizSchema.safeParse({ questions: retryQuestions });
                if (!retryValidation.success || !retryQuestions.length) {
                    return send(res, 502, { error: 'Empty or invalid quiz data from model' });
                }
                setCache(quizCacheKey, retryQuestions);
                return send(res, 200, { questions: retryQuestions });
            }

            if (!questions.length) {
                return send(res, 502, { error: 'Empty or invalid quiz data from model' });
            }

            setCache(quizCacheKey, questions);
            return send(res, 200, { questions });
        }

        return send(res, 404, { error: 'Not found' });
    } catch (error) {
        console.error('API error:', error);
        return send(res, 500, { error: String(error?.message || error) });
    }
});

server.on('error', (err) => {
    if (err && err.code === 'EADDRINUSE') {
        console.error(`Port ${PORT} is already in use. Kill the process using it or set GROQ_PROXY_PORT to a different port.`);
        if (process.platform === 'win32') {
            console.error(`Windows: run ` +
                `'netstat -ano | findstr :${PORT}' then 'taskkill /PID <pid> /F'`);
        } else {
            console.error(`Unix: run 'lsof -i :${PORT}' then 'kill -9 <pid>'`);
        }
        process.exit(1);
    }
    console.error('Server error:', err);
    process.exit(1);
});

server.listen(PORT, () => {
    console.log(`Groq proxy listening on http://localhost:${PORT}`);
});
