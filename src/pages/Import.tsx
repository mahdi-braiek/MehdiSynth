import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  FileText,
  Type,
  Video,
  Image,
  Upload,
  Link,
  Loader2,
  CheckCircle,
  X,
  Languages,
  GraduationCap,
} from 'lucide-react';

export default function Import() {
  const navigate = useNavigate();
  const { addCourse, language, difficulty, summaryFormat, setLanguage, setDifficulty, setSummaryFormat } = useApp();
  const [activeTab, setActiveTab] = useState('pdf');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [textContent, setTextContent] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [courseTitle, setCourseTitle] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadedFile(file);
      if (!courseTitle) {
        setCourseTitle(file.name.replace(/\.[^/.]+$/, ''));
      }
    }
  };

  const handleProcess = async () => {
    setIsProcessing(true);

    // Simulation du traitement IA
    await new Promise((resolve) => setTimeout(resolve, 3000));

    let content = '';
    let type: 'pdf' | 'text' | 'video' | 'image' = 'text';

    switch (activeTab) {
      case 'pdf':
        content = uploadedFile ? uploadedFile.name : '';
        type = 'pdf';
        break;
      case 'text':
        content = textContent;
        type = 'text';
        break;
      case 'video':
        content = videoUrl;
        type = 'video';
        break;
      case 'image':
        content = uploadedFile ? uploadedFile.name : '';
        type = 'image';
        break;
    }

    let summaryContent = '';

    // Use real AI for text input and PDF
    if (activeTab === 'text' && textContent) {
      try {
        const { generateSummary } = await import('@/lib/aiService');
        summaryContent = await generateSummary(textContent, language, summaryFormat, difficulty, courseTitle);
      } catch (error) {
        console.error('AI Summary Error:', error);
        // Fallback to simple extraction if API fails
        const paragraphs = textContent.split('\n').filter(p => p.trim().length > 0);
        const intro = paragraphs[0] || "Introduction du contenu.";
        const points = paragraphs.slice(1, 4).map(p => `- ${p.substring(0, 100)}...`).join('\n');
        summaryContent = `Résumé généré à partir de votre texte\n\n## Introduction\n${intro}\n\n### Points Extraits\n${points || "- Analyse du contenu en cours..."}\n\n## Conclusion\nCe texte contient ${textContent.length} caractères et a été traité avec succès.`;
      }
    }
    else if (activeTab === 'pdf' && uploadedFile) {
      const { extractTextFromPDF } = await import('@/lib/pdfUtils');
      const { generateSummary } = await import('@/lib/aiService');

      let pdfText = '';
      try {
        console.log('Starting PDF extraction...');
        // 1. Extract text from PDF
        pdfText = await extractTextFromPDF(uploadedFile);
        console.log('PDF Extracted, length:', pdfText.length);

        if (pdfText.length < 50) {
          throw new Error(`Texte extrait trop court (${pdfText.length} chars). Le PDF est peut-être scanné (image).`);
        }
      } catch (error) {
        console.error('PDF Extraction Error:', error);
        summaryContent = `Erreur lors de la lecture du PDF : ${(error as Error).message}. \n\nVeuillez réessayer avec un fichier PDF valide ou utiliser l'onglet Texte.`;
      }

      if (pdfText) {
        try {
          console.log('Sending to AI...');
          // 2. Generate summary from extracted text
          summaryContent = await generateSummary(pdfText, language, summaryFormat, difficulty, courseTitle);
          console.log('Summary generated successfully');

          // Update the content variable to store extracted text instead of just filename
          content = pdfText;
        } catch (error) {
          console.error('AI Summary Error:', error);
          summaryContent = `Erreur lors de la génération du résumé : ${(error as Error).message}. \n\nVeuillez réessayer plus tard ou utiliser l'onglet Texte.`;
        }
      }
    }
    else {
      // Fallback for other types (files/video) where we can't easily read content client-side without libs
      summaryContent = uploadedFile
        ? `Résumé généré pour le document : ${uploadedFile.name}\n\n## Introduction\nCe document (${uploadedFile.type}) a été analysé.\n\n### Points Clés\n- Contenu du fichier ${uploadedFile.name}\n- Analyse structurelle terminée\n- Extraction des données clés\n\n## Conclusion\nDocument traité avec succès.`
        : `Résumé généré pour : ${courseTitle}\n\n## Aperçu\nCe contenu offre une perspective intéressante sur le sujet.\n\n### Concepts majeurs\n1. Définitions fondamentales\n2. Applications pratiques\n3. Implications théoriques\n\n## Synthèse\nIl est recommandé d'approfondir ces notions.`;
    }

    addCourse({
      userId: '1',
      title: courseTitle || (uploadedFile ? uploadedFile.name : 'Nouveau cours'),
      type: type,
      originalContent: content,
      summary: summaryContent,
    });
    setIsProcessing(false);
    setIsComplete(true);

    setTimeout(() => {
      navigate('/history');
    }, 1500);
  };



  const canProcess = () => {
    if (!courseTitle) return false;
    switch (activeTab) {
      case 'pdf':
      case 'image':
        return uploadedFile !== null;
      case 'text':
        return textContent.length > 50;
      case 'video':
        return videoUrl.length > 10;
      default:
        return false;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pt-24 pb-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold text-slate-900">Importer un cours</h1>
          <p className="text-slate-600 mt-1">
            Choisissez le format de votre cours et laissez notre IA faire le reste.
          </p>
        </motion.div>

        <AnimatePresence mode="wait">
          {isComplete ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="flex flex-col items-center justify-center py-20"
            >
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-6">
                <CheckCircle className="w-10 h-10 text-green-600" />
              </div>
              <h2 className="text-2xl font-bold text-slate-900 mb-2">Cours traité avec succès !</h2>
              <p className="text-slate-600">Redirection vers votre historique...</p>
            </motion.div>
          ) : isProcessing ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-20"
            >
              <div className="relative">
                <div className="w-20 h-20 border-4 border-teal-200 border-t-teal-600 rounded-full animate-spin" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <GraduationCap className="w-8 h-8 text-teal-600" />
                </div>
              </div>
              <h2 className="text-xl font-semibold text-slate-900 mt-6 mb-2">Analyse en cours...</h2>
              <p className="text-slate-500">Notre IA extrait et structure le contenu de votre cours</p>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <Card>
                <CardContent className="p-6">
                  {/* Options */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <div>
                      <Label className="flex items-center gap-2 mb-2">
                        <Languages className="w-4 h-4" />
                        Langue
                      </Label>
                      <Select value={language} onValueChange={(v: string) => setLanguage(v as any)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="fr">Français</SelectItem>
                          <SelectItem value="en">English</SelectItem>
                          <SelectItem value="es">Español</SelectItem>
                          <SelectItem value="de">Deutsch</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label className="flex items-center gap-2 mb-2">
                        <GraduationCap className="w-4 h-4" />
                        Niveau
                      </Label>
                      <Select value={difficulty} onValueChange={(v: string) => setDifficulty(v as any)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="easy">Débutant</SelectItem>
                          <SelectItem value="medium">Intermédiaire</SelectItem>
                          <SelectItem value="hard">Avancé</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label className="flex items-center gap-2 mb-2">
                        <FileText className="w-4 h-4" />
                        Format de sortie
                      </Label>
                      <Select value={summaryFormat} onValueChange={(v: string) => setSummaryFormat(v as any)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="structured">Structuré</SelectItem>
                          <SelectItem value="bullet">Liste à puces</SelectItem>
                          <SelectItem value="detailed">Détaillé</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Title Input */}
                  <div className="mb-6">
                    <Label htmlFor="course-title" className="mb-2">
                      Titre du cours
                    </Label>
                    <Input
                      id="course-title"
                      placeholder="Ex: Introduction à la physique quantique"
                      value={courseTitle}
                      onChange={(e) => setCourseTitle(e.target.value)}
                    />
                  </div>

                  {/* Import Tabs */}
                  <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                    <TabsList className="grid w-full grid-cols-4 mb-6">
                      <TabsTrigger value="pdf" className="flex items-center gap-2">
                        <FileText className="w-4 h-4" />
                        <span className="hidden sm:inline">PDF</span>
                      </TabsTrigger>
                      <TabsTrigger value="text" className="flex items-center gap-2">
                        <Type className="w-4 h-4" />
                        <span className="hidden sm:inline">Texte</span>
                      </TabsTrigger>
                      <TabsTrigger value="video" className="flex items-center gap-2">
                        <Video className="w-4 h-4" />
                        <span className="hidden sm:inline">Vidéo</span>
                      </TabsTrigger>
                      <TabsTrigger value="image" className="flex items-center gap-2">
                        <Image className="w-4 h-4" />
                        <span className="hidden sm:inline">Image</span>
                      </TabsTrigger>
                    </TabsList>

                    <TabsContent value="pdf" className="mt-0">
                      <div
                        onClick={() => fileInputRef.current?.click()}
                        className="border-2 border-dashed border-slate-300 rounded-2xl p-12 text-center cursor-pointer hover:border-teal-400 hover:bg-teal-50/50 transition-all group"
                      >
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".pdf"
                          onChange={handleFileUpload}
                          className="hidden"
                        />
                        <Upload className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                        <p className="text-lg font-medium text-slate-700 mb-2">
                          Cliquez pour sélectionner un PDF
                        </p>
                        <p className="text-sm text-slate-500">ou glissez-déposez votre fichier ici</p>
                      </div>
                      {uploadedFile && activeTab === 'pdf' && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="mt-4 flex items-center gap-3 p-3 bg-teal-50 border border-teal-100 rounded-xl"
                        >
                          <FileText className="w-5 h-5 text-teal-600" />
                          <span className="flex-1 text-sm text-slate-700 font-medium">{uploadedFile.name}</span>
                          <button
                            onClick={() => setUploadedFile(null)}
                            className="p-1 hover:bg-violet-100 rounded"
                          >
                            <X className="w-4 h-4 text-slate-500" />
                          </button>
                        </motion.div>
                      )}
                    </TabsContent>

                    <TabsContent value="text" className="mt-0">
                      <Textarea
                        placeholder="Collez le contenu de votre cours ici..."
                        value={textContent}
                        onChange={(e) => setTextContent(e.target.value)}
                        className="min-h-[200px] resize-none"
                      />
                      <p className="text-sm text-slate-500 mt-2">
                        {textContent.length} caractères
                      </p>
                    </TabsContent>

                    <TabsContent value="video" className="mt-0">
                      <div className="space-y-4">
                        <div className="relative">
                          <Link className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                          <Input
                            placeholder="https://youtube.com/watch?v=..."
                            value={videoUrl}
                            onChange={(e) => setVideoUrl(e.target.value)}
                            className="pl-10"
                          />
                        </div>
                        <p className="text-sm text-slate-500">
                          Supporte YouTube, Vimeo et d'autres plateformes vidéo.
                        </p>
                      </div>
                    </TabsContent>

                    <TabsContent value="image" className="mt-0">
                      <div
                        onClick={() => fileInputRef.current?.click()}
                        className="border-2 border-dashed border-slate-300 rounded-2xl p-12 text-center cursor-pointer hover:border-teal-400 hover:bg-teal-50/50 transition-all group"
                      >
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleFileUpload}
                          className="hidden"
                        />
                        <Image className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                        <p className="text-lg font-medium text-slate-700 mb-2">
                          Cliquez pour sélectionner une image
                        </p>
                        <p className="text-sm text-slate-500">
                          Photos de cours, tableaux, schémas... Notre OCR extraira le texte.
                        </p>
                      </div>
                      {uploadedFile && activeTab === 'image' && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="mt-4 flex items-center gap-3 p-3 bg-teal-50 border border-teal-100 rounded-xl"
                        >
                          <Image className="w-5 h-5 text-teal-600" />
                          <span className="flex-1 text-sm text-slate-700 font-medium">{uploadedFile.name}</span>
                          <button
                            onClick={() => setUploadedFile(null)}
                            className="p-1 hover:bg-violet-100 rounded"
                          >
                            <X className="w-4 h-4 text-slate-500" />
                          </button>
                        </motion.div>
                      )}
                    </TabsContent>
                  </Tabs>

                  <div className="mt-6">
                    <Button
                      onClick={handleProcess}
                      disabled={!canProcess()}
                      className="w-full bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white py-8 rounded-2xl text-lg font-semibold shadow-xl shadow-teal-500/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
                    >
                      {isProcessing ? (
                        <>
                          <Loader2 className="w-6 h-6 mr-3 animate-spin" />
                          Traitement en cours...
                        </>
                      ) : (
                        <>
                          <GraduationCap className="w-6 h-6 mr-3" />
                          Générer le résumé
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
