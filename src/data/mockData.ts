import type { Course, Quiz, User, UserStats } from '@/types';

export const mockUser: User = {
  id: '1',
  email: 'etudiant@MehdiSynth.fr',
  name: 'MEHDI BRAIEK',
  createdAt: new Date('2024-01-15'),
};

export const mockCourses: Course[] = [
  {
    id: '1',
    userId: '1',
    title: 'Introduction à la Physique Quantique',
    type: 'pdf',
    originalContent: 'Contenu du cours de physique quantique...',
    summary: '## Principes fondamentaux\n\nLa physique quantique décrit le comportement des particules à l\'échelle microscopique. Les concepts clés incluent :\n\n- Dualité onde-particule\n- Principe d\'incertitude de Heisenberg\n- Fonction d\'onde et probabilité\n- Superposition quantique',
    createdAt: new Date('2024-02-01'),
    updatedAt: new Date('2024-02-01'),
  },
  {
    id: '2',
    userId: '1',
    title: 'Histoire de la Révolution Française',
    type: 'video',
    originalContent: 'https://youtube.com/watch?v=example',
    videoSummary: '## Résumé vidéo\n\nCette vidéo explore les causes et conséquences de la Révolution française de 1789. Points clés abordés :\n\n- Crise financière et sociale\n- États généraux et prise de la Bastille\n- Déclaration des droits de l\'homme\n- Terreur et chute de Robespierre',
    createdAt: new Date('2024-02-05'),
    updatedAt: new Date('2024-02-05'),
  },
  {
    id: '3',
    userId: '1',
    title: 'Cours de Biologie Cellulaire',
    type: 'image',
    originalContent: 'image_data',
    summary: '## Structure cellulaire\n\nLa cellule est l\'unité de base de la vie. Composants principaux :\n\n- Membrane plasmique\n- Noyau et ADN\n- Mitochondries (énergie)\n- Ribosomes (synthèse protéique)\n- Appareil de Golgi',
    createdAt: new Date('2024-02-10'),
    updatedAt: new Date('2024-02-10'),
  },
  {
    id: '4',
    userId: '1',
    title: 'Mathématiques - Calcul Différentiel',
    type: 'text',
    originalContent: 'Le calcul différentiel étudie les variations des fonctions...',
    summary: '## Calcul différentiel\n\nLe calcul différentiel permet d\'étudier les taux de variation.\n\n### Concepts essentiels :\n- Dérivée d\'une fonction\n- Tangente à une courbe\n- Extremums (maxima et minima)\n- Théorème des accroissements finis',
    createdAt: new Date('2024-02-12'),
    updatedAt: new Date('2024-02-12'),
  },
];

export const mockQuizzes: Quiz[] = [
  {
    id: '1',
    courseId: '1',
    questions: [
      {
        id: 'q1',
        type: 'qcm',
        question: 'Quel physicien a formulé le principe d\'incertitude ?',
        options: ['Albert Einstein', 'Werner Heisenberg', 'Niels Bohr', 'Max Planck'],
        correctAnswer: 1, // Index de 'Werner Heisenberg'
        explanation: 'Werner Heisenberg a formulé le principe d\'incertitude en 1927, établissant une limite fondamentale à la précision de la connaissance simultanée de certaines paires de variables physiques.',
      },
      {
        id: 'q2',
        type: 'truefalse',
        question: 'La lumière se comporte uniquement comme une onde.',
        correctAnswer: false,
        explanation: 'Faux. La lumière présente une dualité onde-particule, se comportant tantôt comme une onde, tantôt comme une particule (photon) selon les conditions d\'observation.',
      },
      {
        id: 'q3',
        type: 'qcm',
        question: 'Quelle équation décrit l\'évolution de la fonction d\'onde ?',
        options: ['Équation de Schrödinger', 'Équation de Maxwell', 'Équation d\'Einstein', 'Équation de Newton'],
        correctAnswer: 0, // Index de 'Équation de Schrödinger'
        explanation: 'L\'équation de Schrödinger est l\'équation fondamentale de la mécanique quantique qui décrit l\'évolution temporelle de la fonction d\'onde d\'un système physique.',
      },
    ],
    createdAt: new Date('2024-02-01'),
  },
  {
    id: '2',
    courseId: '2',
    questions: [
      {
        id: 'q4',
        type: 'qcm',
        question: 'En quelle année a eu lieu la prise de la Bastille ?',
        options: ['1788', '1789', '1790', '1791'],
        correctAnswer: 1, // Index de '1789'
        explanation: 'La prise de la Bastille a eu lieu le 14 juillet 1789, marquant le début de la Révolution française.',
      },
      {
        id: 'q5',
        type: 'truefalse',
        question: 'Robespierre a survécu à la Terreur.',
        correctAnswer: false,
        explanation: 'Faux. Robespierre a été guillotiné le 28 juillet 1794 (10 thermidor an II), mettant fin à la Terreur.',
      },
    ],
    createdAt: new Date('2024-02-05'),
  },
];

export const mockUserStats: UserStats = {
  totalCourses: 12,
  totalQuizzes: 8,
  averageScore: 78,
  studyTime: 45,
};

export const features = [
  {
    icon: 'FileText',
    title: 'Import Multi-Format',
    description: 'Importez vos cours depuis des PDF, textes, vidéos ou images avec reconnaissance OCR.',
  },
  {
    icon: 'Brain',
    title: 'Résumés Intelligents',
    description: 'Obtenez des résumés structurés et clairs grâce à notre IA avancée.',
  },
  {
    icon: 'Video',
    title: 'Transcription Vidéo',
    description: 'Extrayez automatiquement le contenu des vidéos éducatives.',
  },
  {
    icon: 'HelpCircle',
    title: 'QCM Automatiques',
    description: 'Générez des questions de révision avec corrections détaillées.',
  },
  {
    icon: 'Headphones',
    title: 'Podcasts Éducatifs',
    description: 'Transformez vos cours en podcasts audio pour réviser en déplacement.',
  },
  {
    icon: 'BarChart3',
    title: 'Suivi de Progression',
    description: 'Visualisez vos statistiques d\'apprentissage et améliorez-vous.',
  },
];

export const testimonials = [
  {
    name: 'Marie L.',
    role: 'Étudiante en Médecine',
    content: 'MehdiSynth a révolutionné ma façon de réviser. Je gagne un temps précieux !',
    avatar: 'ML',
  },
  {
    name: 'Thomas B.',
    role: 'Étudiant en Droit',
    content: 'Les QCM générés sont incroyablement pertinents. Mes notes ont augmenté de 20%.',
    avatar: 'TB',
  },
  {
    name: 'Sophie K.',
    role: 'Professeure de Sciences',
    content: 'J\'utilise MehdiSynth pour préparer mes cours. Un outil indispensable !',
    avatar: 'SK',
  },
];

