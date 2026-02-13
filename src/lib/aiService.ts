import Tesseract from 'tesseract.js';

/**
 * AI Service using Groq (OpenAI-compatible) via local backend.
 * This keeps the API key on the server and avoids exposing it in the browser.
 */

type SummaryResponse = { summary: string };
type QuizResponse = { questions: any[] };

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') || '';
const apiUrl = (path: string) => (API_BASE_URL ? `${API_BASE_URL}${path}` : path);

const LANGUAGE_NAMES: Record<string, string> = {
    fr: 'French',
    en: 'English',
    es: 'Spanish',
    de: 'German'
};

const DIFFICULTY_GUIDANCE: Record<string, string> = {
    easy: 'Use simple language, short sentences, and briefly explain technical terms.',
    medium: 'Use clear academic language with balanced detail.',
    hard: 'Use advanced, technical language with nuance and precision.'
};

const SUMMARY_FORMAT_GUIDANCE: Record<string, string> = {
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

const LOCAL_STOPWORDS = new Set([
    'about',
    'after',
    'also',
    'and',
    'are',
    'been',
    'but',
    'can',
    'could',
    'each',
    'for',
    'from',
    'have',
    'into',
    'just',
    'like',
    'more',
    'most',
    'not',
    'other',
    'our',
    'out',
    'over',
    'some',
    'than',
    'that',
    'the',
    'their',
    'there',
    'these',
    'they',
    'this',
    'those',
    'through',
    'under',
    'use',
    'using',
    'very',
    'were',
    'what',
    'when',
    'where',
    'which',
    'while',
    'with',
    'without',
    'you',
    'your',
    'alors',
    'apres',
    'avec',
    'aussi',
    'car',
    'ce',
    'ces',
    'cette',
    'comme',
    'dans',
    'des',
    'donc',
    'elle',
    'elles',
    'entre',
    'est',
    'et',
    'eux',
    'il',
    'ils',
    'je',
    'la',
    'le',
    'les',
    'leur',
    'leurs',
    'lui',
    'mais',
    'mes',
    'mon',
    'nos',
    'notre',
    'nous',
    'par',
    'pas',
    'pour',
    'que',
    'qui',
    'ses',
    'son',
    'sur',
    'tes',
    'toi',
    'ton',
    'une',
    'vos',
    'votre',
    'vous'
]);

async function postJSON<T>(url: string, body: unknown): Promise<T> {
    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });

    if (!response.ok) {
        const errText = await response.text().catch(() => response.statusText);
        let message = errText || `HTTP ${response.status}`;
        try {
            const parsed = JSON.parse(errText);
            if (parsed && typeof parsed.error === 'string') {
                message = parsed.error;
            }
        } catch {
            // ignore parse errors
        }
        throw new Error(message);
    }

    return response.json() as Promise<T>;
}

function isRateLimitError(message: string) {
    return /rate limit|rate_limit|tpm|tokens per minute|tokens per day|tpd|429/i.test(message);
}

function looksLikeServiceNotice(text: string) {
    return /important notice|pollinations|legacy text api|enter\.pollinations\.ai/i.test(text);
}

function buildSummaryPrompt(
    text: string,
    language: string,
    summaryFormat: string,
    difficulty: string,
    title: string
) {
    const languageName = LANGUAGE_NAMES[language] || 'French';
    const difficultyGuidance = DIFFICULTY_GUIDANCE[difficulty] || DIFFICULTY_GUIDANCE.medium;
    const formatGuidance = SUMMARY_FORMAT_GUIDANCE[summaryFormat] || SUMMARY_FORMAT_GUIDANCE.structured;
    const titleLine = title ? `COURSE TITLE: ${title}\n` : '';

    return `
OUTPUT LANGUAGE: ${languageName}
DIFFICULTY: ${difficulty}
GUIDANCE: ${difficultyGuidance}

FORMAT:
${formatGuidance}

${titleLine}SOURCE TEXT:
${text}
`;
}

function splitSentences(text: string) {
    const matches = text.match(/[^.!?]+[.!?]+|[^.!?]+$/g);
    if (!matches) return [];
    return matches.map((sentence) => sentence.trim()).filter(Boolean);
}

function tokenize(text: string) {
    const tokens = text.toLowerCase().match(/\p{L}+/gu);
    return tokens ? tokens.filter((token) => token.length >= 4 && !LOCAL_STOPWORDS.has(token)) : [];
}

function buildFrequencyMap(text: string) {
    const counts = new Map<string, number>();
    for (const token of tokenize(text)) {
        counts.set(token, (counts.get(token) ?? 0) + 1);
    }
    return counts;
}

function scoreSentence(sentence: string, frequencies: Map<string, number>) {
    let score = 0;
    for (const token of tokenize(sentence)) {
        score += frequencies.get(token) ?? 0;
    }
    return score;
}

function pickTopSentences(sentences: string[], frequencies: Map<string, number>, limit: number) {
    const scored = sentences.map((sentence, index) => ({
        sentence,
        index,
        score: scoreSentence(sentence, frequencies)
    }));

    scored.sort((a, b) => b.score - a.score || a.index - b.index);
    const selected = scored.slice(0, limit).sort((a, b) => a.index - b.index);
    return selected.map((entry) => entry.sentence);
}

function truncateSentence(sentence: string, maxLength: number) {
    if (sentence.length <= maxLength) return sentence;
    return sentence.slice(0, maxLength).replace(/\s+\S*$/, '').trim() + '...';
}

function generateLocalSummary(
    text: string,
    language: string,
    summaryFormat: string,
    title: string
) {
    const cleaned = text.replace(/\s+/g, ' ').trim();
    if (!cleaned) return 'No content available.';

    const sentences = splitSentences(cleaned);
    if (!sentences.length) return truncateSentence(cleaned, 480);

    const frequencies = buildFrequencyMap(cleaned);
    const topSentences = pickTopSentences(sentences, frequencies, 8);

    const intro = truncateSentence(sentences[0] || topSentences[0], 220);
    const points = topSentences.slice(0, 5).map((sentence) => truncateSentence(sentence, 140));
    const core = topSentences.slice(2, 4).map((sentence) => truncateSentence(sentence, 160)).join(' ');
    const apps = topSentences.slice(4, 6).map((sentence) => truncateSentence(sentence, 160)).join(' ');
    const conclusion = truncateSentence(topSentences[topSentences.length - 1] || intro, 180);

    const labels = {
        fr: {
            intro: 'Introduction',
            keyPoints: 'Points Cles',
            core: 'Concepts',
            apps: 'Applications',
            conclusion: 'Conclusion'
        },
        en: {
            intro: 'Introduction',
            keyPoints: 'Key Points',
            core: 'Core Concepts',
            apps: 'Applications',
            conclusion: 'Conclusion'
        },
        es: {
            intro: 'Introduccion',
            keyPoints: 'Puntos Clave',
            core: 'Conceptos',
            apps: 'Aplicaciones',
            conclusion: 'Conclusion'
        },
        de: {
            intro: 'Einleitung',
            keyPoints: 'Kernpunkte',
            core: 'Konzepte',
            apps: 'Anwendungen',
            conclusion: 'Fazit'
        }
    } as const;

    const chosen = labels[language as keyof typeof labels] || labels.en;
    const titleLine = title ? `# ${title}\n\n` : '';

    if (summaryFormat === 'bullet') {
        const bullets = points.slice(0, 8).map((sentence) => `- ${sentence}`).join('\n');
        return `${titleLine}${bullets}`;
    }

    if (summaryFormat === 'detailed') {
        return `${titleLine}## ${chosen.intro}\n${intro}\n\n## ${chosen.keyPoints}\n${points
            .map((sentence) => `- ${sentence}`)
            .join('\n')}\n\n## ${chosen.core}\n${core || intro}\n\n## ${chosen.apps}\n${apps || intro}\n\n## ${chosen.conclusion}\n${conclusion}`;
    }

    return `${titleLine}## ${chosen.intro}\n${intro}\n\n### ${chosen.keyPoints}\n${points
        .map((sentence) => `- ${sentence}`)
        .join('\n')}\n\n### ${chosen.core}\n${core || intro}\n\n### ${chosen.apps}\n${apps || intro}\n\n## ${chosen.conclusion}\n${conclusion}`;
}

async function generateSummaryWithPollinations(
    text: string,
    language: string,
    summaryFormat: string,
    difficulty: string,
    title: string
) {
    const systemPrompt = 'You are an expert educational assistant. Summarize the provided text clearly and accurately.';
    const userPrompt = buildSummaryPrompt(text, language, summaryFormat, difficulty, title);
    const response = await fetch('https://text.pollinations.ai/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: userPrompt }
            ],
            model: 'openai'
        })
    });

    if (!response.ok) {
        const errText = await response.text().catch(() => response.statusText);
        throw new Error(errText || `Pollinations error ${response.status}`);
    }

    const content = await response.text();
    if (looksLikeServiceNotice(content)) {
        throw new Error('pollinations_notice');
    }
    return content;
}

/**
 * Generates a structured summary from text content
 */
export async function generateSummary(
    text: string,
    language: string = 'fr',
    summaryFormat: string = 'structured',
    difficulty: string = 'medium',
    title: string = ''
): Promise<string> {
    try {
        const result = await postJSON<SummaryResponse>(apiUrl('/api/ai/summary'), {
            text,
            language,
            summaryFormat,
            difficulty,
            title
        });
        if (!result?.summary) throw new Error("Reponse IA invalide.");
        if (looksLikeServiceNotice(result.summary)) {
            throw new Error('pollinations_notice');
        }
        return result.summary;
    } catch (error) {
        const message = String((error as Error)?.message || '');
        if (isRateLimitError(message) || message === 'pollinations_notice') {
            try {
                return await generateSummaryWithPollinations(text, language, summaryFormat, difficulty, title);
            } catch {
                return generateLocalSummary(text, language, summaryFormat, title);
            }
        }
        throw error;
    }
}

/**
 * Generates quiz questions (QCM) from text content
 */
export async function generateQuiz(
    text: string,
    numberOfQuestions: number = 3,
    language: string = 'fr',
    difficulty: string = 'medium'
): Promise<any[]> {
    const result = await postJSON<QuizResponse>(apiUrl('/api/ai/quiz'), {
        text,
        numberOfQuestions,
        language,
        difficulty
    });
    if (!Array.isArray(result?.questions)) throw new Error("Réponse IA invalide.");
    return result.questions;
}

/**
 * Extracts text from an image using Tesseract.js (Local WASM)
 */
export async function extractTextFromImage(imageData: string): Promise<string> {
    try {
        const result = await Tesseract.recognize(
            imageData,
            'eng+fra', // Support English and French
            {
                logger: m => console.log(m) // Optional logger
            }
        );

        return result.data.text;
    } catch (error) {
        console.error('OCR Error:', error);
        throw new Error("Erreur lors de l'extraction du texte de l'image.");
    }
}


