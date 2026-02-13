import { useState, useEffect, useRef, useCallback, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import {
  ArrowLeft,
  FileText,
  Video,
  Image,
  Type,
  Download,
  Share2,
  Copy,
  CheckCircle,
  RefreshCw,
  Headphones,
  HelpCircle,
  Sparkles,
} from 'lucide-react';

const FALLBACK_IMAGE_SRC = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f8fafc"/><stop offset="100%" stop-color="#e2e8f0"/></linearGradient></defs><rect width="1200" height="675" fill="url(#bg)"/><rect x="300" y="150" width="600" height="375" rx="28" fill="white" stroke="#cbd5e1" stroke-width="3"/><circle cx="450" cy="300" r="42" fill="#94a3b8"/><path d="M360 440 L520 300 L640 380 L760 300 L840 360 L840 460 L360 460 Z" fill="#94a3b8"/></svg>'
)}`;

export default function Summary() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    getCourseById,
    addQuiz,
    updateCourseSummary,
    language,
    difficulty,
    summaryFormat,
    quizQuestionCount,
    setQuizQuestionCount,
  } = useApp();
  const [copied, setCopied] = useState(false);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const [isRegeneratingSummary, setIsRegeneratingSummary] = useState(false);

  const course = id ? getCourseById(id) : undefined;

  if (!course) {
    return (
      <div className="min-h-screen bg-slate-50 pt-24 pb-12 flex items-center justify-center">
        <div className="text-center">
          <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Cours non trouvé</h2>
          <p className="text-slate-600 mb-4">Le cours que vous recherchez n'existe pas.</p>
          <Link to="/history">
            <Button>Retour à l'historique</Button>
          </Link>
        </div>
      </div>
    );
  }

  const getTypeIcon = () => {
    switch (course.type) {
      case 'pdf':
        return <FileText className="w-5 h-5" />;
      case 'video':
        return <Video className="w-5 h-5" />;
      case 'image':
        return <Image className="w-5 h-5" />;
      default:
        return <Type className="w-5 h-5" />;
    }
  };

  const getTypeLabel = () => {
    switch (course.type) {
      case 'pdf':
        return 'PDF';
      case 'video':
        return 'Vidéo';
      case 'image':
        return 'Image';
      default:
        return 'Texte';
    }
  };

  const getTypeColor = () => {
    switch (course.type) {
      case 'pdf':
        return 'bg-red-500/10 text-red-700 border border-red-200/50 backdrop-blur-sm';
      case 'video':
        return 'bg-teal-500/10 text-teal-700 border border-teal-200/50 backdrop-blur-sm';
      case 'image':
        return 'bg-emerald-500/10 text-emerald-700 border border-emerald-200/50 backdrop-blur-sm';
      default:
        return 'bg-cyan-500/10 text-cyan-700 border border-cyan-200/50 backdrop-blur-sm';
    }
  };

  const handleCopy = () => {
    const content = course.summary || course.videoSummary || '';
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRegenerateSummary = async () => {
    const sourceText = normalizeText(course.originalContent || '');
    if (!sourceText || isProbablyUrl(sourceText) || isProbablyFilename(sourceText)) {
      alert("Impossible de régénérer: le contenu source n'est pas un texte exploitable.");
      return;
    }

    setIsRegeneratingSummary(true);
    try {
      const { generateSummary } = await import('@/lib/aiService');
      const newSummary = await generateSummary(sourceText, language, summaryFormat, difficulty, course.title);
      updateCourseSummary(course.id, newSummary);
    } catch (error) {
      console.error('Summary regeneration error:', error);
      const message = (error as Error).message || 'Erreur inconnue';
      alert(`Erreur lors de la régénération du résumé: ${message}`);
    } finally {
      setIsRegeneratingSummary(false);
    }
  };

  const stripEmojis = (value: string) =>
    value.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ' ');

  const normalizeForQuery = (value: string) =>
    stripEmojis(value)
      .replace(/[#*`>]/g, ' ')
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const hashString = (value: string) => {
    let hash = 0;
    for (let i = 0; i < value.length; i += 1) {
      hash = (hash * 31 + value.charCodeAt(i)) | 0;
    }
    return Math.abs(hash);
  };

  const STOPWORDS = new Set([
    'a',
    'about',
    'after',
    'all',
    'also',
    'an',
    'and',
    'are',
    'as',
    'at',
    'be',
    'been',
    'but',
    'by',
    'can',
    'for',
    'from',
    'had',
    'has',
    'have',
    'if',
    'in',
    'into',
    'is',
    'it',
    'its',
    'more',
    'most',
    'not',
    'of',
    'on',
    'or',
    'our',
    'out',
    'over',
    'such',
    'than',
    'that',
    'the',
    'their',
    'there',
    'these',
    'they',
    'this',
    'to',
    'too',
    'under',
    'up',
    'use',
    'using',
    'very',
    'was',
    'were',
    'what',
    'when',
    'where',
    'which',
    'who',
    'will',
    'with',
    'without',
    'you',
    'your',
    'alors',
    'apres',
    'avec',
    'aussi',
    'aux',
    'avec',
    'car',
    'ce',
    'ces',
    'cette',
    'comme',
    'dans',
    'des',
    'donc',
    'du',
    'elle',
    'elles',
    'en',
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
    'ne',
    'nos',
    'notre',
    'nous',
    'ou',
    'par',
    'pas',
    'pour',
    'que',
    'qui',
    'sa',
    'se',
    'ses',
    'son',
    'sur',
    'ta',
    'te',
    'tes',
    'toi',
    'ton',
    'tu',
    'un',
    'une',
    'vos',
    'votre',
    'vous',
  ]);

  const extractKeywords = (text: string, limit: number = 8) => {
    const cleaned = normalizeForQuery(text);
    const tokens = cleaned
      .toLowerCase()
      .split(/\s+/)
      .map((token) => token.trim())
      .filter((token) => token.length >= 4 && !STOPWORDS.has(token));

    if (!tokens.length) return [];

    const counts = new Map<string, number>();
    for (const token of tokens) {
      counts.set(token, (counts.get(token) ?? 0) + 1);
    }

    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
      .slice(0, limit)
      .map(([token]) => token);
  };


  const pickImageStyle = (heading: string, context: string) => {
    const normalized = normalizeForQuery(`${heading} ${context}`).toLowerCase();
    if (/(diagram|sch(é|e)ma|schema|concept|notion|key|cl(é|e)|points?)/i.test(normalized)) {
      return 'clean modern infographic illustration with simple shapes and subtle gradients, conceptual visualization';
    }
    if (/(histor|timeline|chronolog|date|era|si(è|e)cle|r(é|e)volution)/i.test(normalized)) {
      return 'realistic editorial illustration with historical atmosphere, cinematic lighting, detailed scene';
    }
    if (/(math|calcul|equation|formule|alg(è|e)bre|geometry|g(é|e)om(é|e)tr)/i.test(normalized)) {
      return 'clean vector style illustration with geometric shapes and crisp lines, minimal and precise';
    }
    if (/(bio|cell|mol(é|e)cule|anatom|dna|protein|mitochond)/i.test(normalized)) {
      return 'scientific illustration in lab style, highly detailed and realistic, clean white background';
    }
    if (/(logiciel|software|programm|code|develop|applic|system|transition|activit)/i.test(normalized)) {
      return 'modern tech illustration showing software engineering concepts, clean digital art style, professional';
    }
    return 'clean modern educational illustration, high quality, detailed, professional, realistic style';
  };

  const makeImagePrompt = (heading: string, context: string) => {
    const cleanHeading = normalizeForQuery(heading);
    const cleanContext = normalizeForQuery(context);
    const cleanTitle = normalizeForQuery(course.title);
    const cleanCourseText = normalizeForQuery(
      course.summary || course.videoSummary || course.originalContent || ''
    );

    // Extract the most meaningful content keywords
    const keywords = extractKeywords(`${cleanHeading} ${cleanContext}`, 8);
    const titleKeywords = extractKeywords(cleanTitle, 3);
    const courseKeywords = extractKeywords(cleanCourseText, 6);
    const allKeywords = [...new Set([...titleKeywords, ...courseKeywords, ...keywords])].slice(0, 10);

    // Build a SHORT, direct prompt — Pollinations works best with concise prompts
    const topic = allKeywords.length > 0 ? allKeywords.join(' ') : cleanHeading || cleanTitle || 'education';
    const style = pickImageStyle(cleanHeading, cleanContext);

    // Keep prompt under 200 chars for best results with flux
    return `${style} about ${topic}, professional, high quality, realistic`;
  };

  const makeAiImageUrl = (heading: string, context: string, seedHint: string) => {
    const prompt = makeImagePrompt(heading, context);
    console.log('[AiImage] prompt:', prompt);
    const seed = hashString(`${course.id}:${seedHint}:v4`);

    const params = new URLSearchParams({
      width: '768',
      height: '432',
      seed: String(seed),
      model: 'flux',
      nologo: 'true',
      nofeed: 'true',
      safe: 'true',
      enhance: 'false',
    });

    return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?${params.toString()}`;
  };

  const buildLocalIllustration = (heading: string) => {
    const seed = hashString(`${course.id}:${heading}`);
    const palette = ['#0f766e', '#0ea5e9', '#22c55e', '#f97316', '#64748b'];
    const pick = (offset: number) => palette[(seed + offset) % palette.length];
    const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${pick(0)}" stop-opacity="0.15"/>
      <stop offset="100%" stop-color="${pick(1)}" stop-opacity="0.25"/>
    </linearGradient>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${pick(2)}" stop-opacity="0.85"/>
      <stop offset="100%" stop-color="${pick(3)}" stop-opacity="0.85"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="675" fill="url(#bg)"/>
  <rect x="120" y="110" width="960" height="455" rx="36" fill="#ffffff" fill-opacity="0.85"/>
  <rect x="180" y="180" width="300" height="28" rx="14" fill="url(#accent)"/>
  <rect x="180" y="240" width="720" height="16" rx="8" fill="${pick(4)}" fill-opacity="0.35"/>
  <rect x="180" y="280" width="640" height="16" rx="8" fill="${pick(0)}" fill-opacity="0.25"/>
  <circle cx="860" cy="360" r="120" fill="${pick(1)}" fill-opacity="0.22"/>
  <circle cx="900" cy="380" r="70" fill="${pick(2)}" fill-opacity="0.35"/>
  <rect x="220" y="340" width="360" height="160" rx="24" fill="${pick(3)}" fill-opacity="0.15"/>
</svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  };

  const handleImageError = (event: React.SyntheticEvent<HTMLImageElement>) => {
    const img = event.currentTarget;
    if (img.dataset.fallback === 'true') return;
    img.dataset.fallback = 'true';
    const heading = img.dataset.heading || img.alt || 'Illustration';
    img.src = buildLocalIllustration(heading) || FALLBACK_IMAGE_SRC;
  };

  const AiImage = ({ src, alt, heading }: { src: string; alt: string; heading: string }) => {
    const [loaded, setLoaded] = useState(false);
    const [error, setError] = useState(false);
    const imgRef = useRef<HTMLImageElement>(null);
    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
      // Timeout fallback: if image doesn't load in 20s, show SVG placeholder
      timeoutRef.current = setTimeout(() => {
        if (!loaded) setError(true);
      }, 20000);
      return () => { if (timeoutRef.current) clearTimeout(timeoutRef.current); };
    }, [loaded]);

    const onLoad = useCallback(() => {
      setLoaded(true);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    }, []);

    const onError = useCallback(() => {
      setError(true);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    }, []);

    const fallbackSrc = buildLocalIllustration(heading) || FALLBACK_IMAGE_SRC;

    return (
      <div className="relative w-full h-64 bg-slate-100">
        {!loaded && !error && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-full h-full bg-gradient-to-r from-slate-100 via-slate-200 to-slate-100 animate-pulse" />
            <div className="absolute flex flex-col items-center gap-2 text-slate-400">
              <RefreshCw className="w-6 h-6 animate-spin" />
              <span className="text-xs">Génération de l'image...</span>
            </div>
          </div>
        )}
        <img
          ref={imgRef}
          src={error ? fallbackSrc : src}
          alt={alt}
          data-heading={heading}
          className={`w-full h-64 object-cover transition-opacity duration-500 ${loaded || error ? 'opacity-100' : 'opacity-0'}`}
          onLoad={onLoad}
          onError={onError}
        />
      </div>
    );
  };

  const shouldAddImageForHeading = (heading: string) => {
    const normalized = heading.trim().toLowerCase();
    if (!normalized) return false;
    if (normalized.includes('conclusion')) return false;
    if (normalized.includes('synthèse')) return false;
    if (normalized.includes('synthese')) return false;
    return true;
  };

  const normalizeText = (value: string) => value.replace(/\s+/g, ' ').trim();
  const isProbablyUrl = (value: string) => /^https?:\/\//i.test(value.trim());
  const isProbablyFilename = (value: string) => /\.(pdf|png|jpg|jpeg|gif|webp)$/i.test(value.trim());
  const isPlaceholderSummary = (value: string) =>
    /R[ée]sum[ée] g[ée]n[ée]r[ée]|Erreur lors de|Document trait[ée]|Ce contenu offre une perspective/i.test(value);

  const pickQuizSourceText = () => {
    const summaryText = normalizeText(course.summary || course.videoSummary || '');
    const originalText = normalizeText(course.originalContent || '');

    const hasGoodSummary = summaryText.length >= 120 && !isPlaceholderSummary(summaryText);
    const hasGoodOriginal =
      originalText.length >= 200 &&
      !isProbablyUrl(originalText) &&
      !isProbablyFilename(originalText);

    if (hasGoodOriginal) return originalText;
    if (hasGoodSummary) return summaryText;
    return originalText || summaryText;
  };

  const handleGenerateQuiz = async () => {
    setIsGeneratingQuiz(true);
    const safeQuestionCount = quizQuestionCount;

    try {
      const { generateQuiz } = await import('@/lib/aiService');
      const content = pickQuizSourceText();

      const runGenerate = () => generateQuiz(content, safeQuestionCount, language, difficulty);
      let questions = await runGenerate();

      addQuiz({
        courseId: course.id,
        questions: questions,
      });

      setIsGeneratingQuiz(false);
      navigate(`/quiz/${course.id}`);
    } catch (error) {
      console.error('Quiz generation error:', error);
      const rawMessage = (error as Error).message || 'Erreur inconnue';
      const isRateLimit = /rate limit|rate_limit|tpm|tokens per minute/i.test(rawMessage);
      if (isRateLimit) {
        const retryDelayMs = 5000;
        await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
        try {
          const { generateQuiz } = await import('@/lib/aiService');
          const content = pickQuizSourceText();
          const questions = await generateQuiz(content, safeQuestionCount, language, difficulty);
          addQuiz({
            courseId: course.id,
            questions: questions,
          });
          setIsGeneratingQuiz(false);
          navigate(`/quiz/${course.id}`);
          return;
        } catch (retryError) {
          console.error('Quiz retry error:', retryError);
          const wantsRetry = window.confirm(
            "Limite de requêtes atteinte. Voulez-vous réessayer maintenant ?"
          );
          if (wantsRetry) {
            setIsGeneratingQuiz(false);
            handleGenerateQuiz();
            return;
          }
        }
      }

      const friendlyMessage = isRateLimit
        ? "Limite de requêtes atteinte. Attendez un peu puis réessayez."
        : `Erreur génération Quiz: ${rawMessage}`;
      alert(friendlyMessage);
      setIsGeneratingQuiz(false);

      // Fallback to mock quiz on error
      const newQuiz = {
        courseId: course.id,
        questions: Array.from({ length: safeQuestionCount }, (_, index) => ({
          id: String(index + 1),
          type: 'qcm' as const,
          question: `Question ${index + 1} : Quel est le point clé abordé ?`,
          options: ['Option A', 'Option B', 'Option C', 'Option D'],
          correctAnswer: 'Option A',
          explanation: 'Cette réponse est correcte car elle correspond au contenu principal.',
        })),
      };

      addQuiz(newQuiz);
      navigate(`/quiz/${course.id}`);
    }
  };

  const handleGenerateAudio = async () => {
    setIsGeneratingAudio(true);
    await new Promise((resolve) => setTimeout(resolve, 3000));
    setIsGeneratingAudio(false);
    alert('Podcast généré avec succès ! (Simulation)');
  };

  const renderSummary = () => {
    const content = course.summary || course.videoSummary || '';
    const lines = content.split('\n');
    const elements: ReactNode[] = [];
    let insertedImages = 0;
    const maxImages = 3;

    for (let index = 0; index < lines.length; index++) {
      const line = lines[index] ?? '';
      const trimmed = line.trim();

      const imageMatch = trimmed.match(/^!\[(.*?)\]\((.*?)\)\s*$/);
      if (imageMatch) {
        const alt = imageMatch[1] || 'Illustration';
        const src = imageMatch[2] || '';
        if (src) {
          elements.push(
            <Card key={`img-${index}`} className="border border-slate-200/60 bg-white/70 backdrop-blur-sm overflow-hidden my-4">
              <img
                src={src}
                alt={alt}
                data-heading={alt}
                className="w-full h-64 object-cover"
                loading="lazy"
                decoding="async"
                onError={handleImageError}
              />
              <CardContent className="px-6 py-4">
                <p className="text-sm text-slate-600">{alt}</p>
              </CardContent>
            </Card>
          );
        }
        continue;
      }

      const h2Match = line.match(/^##\s*(.*)$/);
      if (h2Match) {
        const headingText = (h2Match[1] || '').trim();
        elements.push(
          <div key={`h2-${index}`} className="flex items-center mt-8 mb-4">
            <div className="h-8 w-1.5 bg-gradient-to-b from-teal-500 to-cyan-500 rounded-full mr-4 shadow-sm shadow-teal-500/20"></div>
            <h2 className="text-2xl font-bold text-slate-900">
              {headingText}
            </h2>
          </div>
        );

        if (insertedImages < maxImages && shouldAddImageForHeading(headingText)) {
          const contextLines: string[] = [];
          for (let lookahead = index + 1; lookahead < lines.length; lookahead += 1) {
            const nextLine = lines[lookahead] ?? '';
            if (/^##\s*/.test(nextLine)) break;
            if (nextLine.trim().length === 0) continue;
            // Skip markdown image lines and formatting-only lines
            if (/^!\[/.test(nextLine.trim())) continue;
            if (/^[-*]{3,}$/.test(nextLine.trim())) continue;
            contextLines.push(nextLine.replace(/^[-*]\s+/, '').replace(/^###\s*/, '').replace(/\*\*/g, ''));
            if (contextLines.join(' ').length > 350) break;
          }
          const context = contextLines.join(' ');
          const imgSrc = makeAiImageUrl(headingText, context, `${headingText}-${index}`);
          elements.push(
            <Card
              key={`section-img-${index}`}
              className="border border-slate-200/60 bg-white/70 backdrop-blur-sm overflow-hidden mb-6"
            >
              <AiImage
                src={imgSrc}
                alt={`Illustration: ${headingText}`}
                heading={headingText}
              />
              <CardContent className="px-6 py-4">
                <p className="text-sm text-slate-600">Illustration: {headingText}</p>
              </CardContent>
            </Card>
          );
          insertedImages++;
        }
        continue;
      }

      const h3Match = line.match(/^###\s*(.*)$/);
      if (h3Match) {
        elements.push(
          <h3 key={`h3-${index}`} className="text-xl font-semibold text-slate-800 mt-6 mb-3">
            {(h3Match[1] || '').trim()}
          </h3>
        );
        continue;
      }

      if (/^-\s+/.test(line)) {
        elements.push(
          <li key={`li-${index}`} className="ml-6 text-slate-700 mb-2">
            {line.replace(/^-\s+/, '')}
          </li>
        );
        continue;
      }

      if (line.startsWith('1. ') || line.startsWith('2. ') || line.startsWith('3. ') || line.startsWith('4. ')) {
        elements.push(
          <li key={`ol-${index}`} className="ml-6 text-slate-700 mb-2">
            {line.substring(3)}
          </li>
        );
        continue;
      }

      if (trimmed === '') {
        elements.push(<div key={`spacer-${index}`} className="h-4" />);
        continue;
      }

      if (line.startsWith('---')) {
        elements.push(<hr key={`hr-${index}`} className="my-6 border-slate-200" />);
        continue;
      }

      if (line.startsWith('*') && line.endsWith('*')) {
        elements.push(
          <p key={`italic-${index}`} className="text-sm text-slate-500 italic mt-4">
            {line.replace(/\*/g, '')}
          </p>
        );
        continue;
      }

      elements.push(
        <p key={`p-${index}`} className="text-slate-700 mb-2">
          {line}
        </p>
      );
    }

    return elements;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-teal-50/10 to-cyan-50/20 pt-24 pb-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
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
              <h1 className="text-3xl font-bold text-slate-900">{course.title}</h1>
              <div className="flex items-center gap-3 mt-2">
                <Badge className={getTypeColor()}>
                  <span className="flex items-center gap-1">
                    {getTypeIcon()}
                    {getTypeLabel()}
                  </span>
                </Badge>
                <span className="text-sm text-slate-500">
                  {new Date(course.createdAt).toLocaleDateString('fr-FR')}
                </span>
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleRegenerateSummary}
                disabled={isRegeneratingSummary}
                className="rounded-xl hover:bg-teal-50 hover:text-teal-700 hover:border-teal-200"
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${isRegeneratingSummary ? 'animate-spin' : ''}`} />
                {isRegeneratingSummary ? 'Régénération...' : 'Régénérer'}
              </Button>
              <Button variant="outline" size="sm" onClick={handleCopy} className="rounded-xl hover:bg-teal-50 hover:text-teal-700 hover:border-teal-200">
                {copied ? <CheckCircle className="w-4 h-4 mr-2" /> : <Copy className="w-4 h-4 mr-2" />}
                {copied ? 'Copié !' : 'Copier'}
              </Button>
              <Button variant="outline" size="sm" className="rounded-xl hover:bg-teal-50 hover:text-teal-700 hover:border-teal-200" onClick={() => {
                const btn = document.getElementById('pdf-btn');
                if (btn) {
                  btn.innerHTML = `<span class="animate-spin mr-2">⏳</span> Export...`;
                  setTimeout(() => {
                    alert("PDF téléchargé avec succès ! (Simulation)");
                    btn.innerHTML = `<svg class="w-4 h-4 mr-2" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" x2="12" y1="15" y2="3"></line></svg> PDF`;
                  }, 1500);
                }
              }} id="pdf-btn">
                <Download className="w-4 h-4 mr-2" />
                PDF
              </Button>
              <Button variant="outline" size="sm">
                <Share2 className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </motion.div>

        {/* Content */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <Tabs defaultValue="summary" className="w-full">
            <TabsList className="mb-6">
              <TabsTrigger value="summary" className="flex items-center gap-2">
                <FileText className="w-4 h-4" />
                Résumé
              </TabsTrigger>
              {course.videoSummary && (
                <TabsTrigger value="video" className="flex items-center gap-2">
                  <Video className="w-4 h-4" />
                  Résumé vidéo
                </TabsTrigger>
              )}
              <TabsTrigger value="original" className="flex items-center gap-2">
                <Type className="w-4 h-4" />
                Original
              </TabsTrigger>
            </TabsList>

            <TabsContent value="summary" className="mt-0">
              <Card className="glass-card border-none">
                <CardContent className="p-8">
                  <div className="prose prose-slate max-w-none">{renderSummary()}</div>
                </CardContent>
              </Card>
            </TabsContent>

            {course.videoSummary && (
              <TabsContent value="video" className="mt-0">
                <Card className="glass-card border-none">
                  <CardContent className="p-8">
                    <div className="prose prose-slate max-w-none">
                      {course.videoSummary.split('\n').map((line, index) => {
                        if (/^##\s*/.test(line)) {
                          return (
                            <div key={index} className="flex items-center mt-8 mb-4">
                              <div className="h-8 w-1.5 bg-gradient-to-b from-teal-500 to-cyan-500 rounded-full mr-4 shadow-sm shadow-teal-500/20"></div>
                              <h2 className="text-2xl font-bold text-slate-900">
                                {line.replace(/^##\s*/, '')}
                              </h2>
                            </div>
                          );
                        }
                        if (/^-\s+/.test(line)) {
                          return (
                            <li key={index} className="ml-6 text-slate-700 mb-2">
                              {line.replace(/^-\s+/, '')}
                            </li>
                          );
                        }
                        if (line.trim() === '') {
                          return <div key={index} className="h-4" />;
                        }
                        return (
                          <p key={index} className="text-slate-700 mb-2">
                            {line}
                          </p>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            )}

            <TabsContent value="original" className="mt-0">
              <Card className="glass-card border-none">
                <CardContent className="p-8">
                  <p className="text-slate-700 whitespace-pre-wrap">{course.originalContent}</p>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className="mt-8"
        >
          <Card className="border-none bg-white/60 backdrop-blur-sm">
            <CardContent className="p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
                <div>
                  <h3 className="font-semibold text-slate-900">Nombre de questions</h3>
                  <p className="text-sm text-slate-500">Choisissez entre 10 et 20 questions.</p>
                </div>
                <div className="text-2xl font-bold text-teal-700">{quizQuestionCount}</div>
              </div>
              <Slider
                min={10}
                max={20}
                step={1}
                value={[quizQuestionCount]}
                onValueChange={(value) => setQuizQuestionCount(value[0] ?? 10)}
              />
            </CardContent>
          </Card>
        </motion.div>

        {/* Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4"
        >
          <Card className="hover:shadow-xl hover:shadow-teal-500/10 transition-all border-none bg-white/60 backdrop-blur-sm cursor-pointer group" onClick={handleGenerateQuiz}>
            <CardContent className="p-6 flex items-center gap-4">
              <div className="w-12 h-12 bg-teal-100 rounded-xl flex items-center justify-center group-hover:bg-teal-600 group-hover:text-white transition-colors">
                <HelpCircle className="w-6 h-6 text-teal-600 group-hover:text-white" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-slate-900 group-hover:text-teal-700 transition-colors">Générer un QCM</h3>
                <p className="text-sm text-slate-500">Créer des questions de révision</p>
              </div>
              {isGeneratingQuiz && <Sparkles className="w-5 h-5 text-teal-600 animate-pulse" />}
            </CardContent>
          </Card>

          <Card className="hover:shadow-xl hover:shadow-cyan-500/10 transition-all border-none bg-white/60 backdrop-blur-sm cursor-pointer group" onClick={handleGenerateAudio}>
            <CardContent className="p-6 flex items-center gap-4">
              <div className="w-12 h-12 bg-cyan-100 rounded-xl flex items-center justify-center group-hover:bg-cyan-600 group-hover:text-white transition-colors">
                <Headphones className="w-6 h-6 text-cyan-600 group-hover:text-white" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-slate-900 group-hover:text-cyan-700 transition-colors">Créer un podcast</h3>
                <p className="text-sm text-slate-500">Écouter le résumé en audio</p>
              </div>
              {isGeneratingAudio && <Sparkles className="w-5 h-5 text-cyan-600 animate-pulse" />}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
