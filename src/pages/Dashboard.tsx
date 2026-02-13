import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { mockUserStats } from '@/data/mockData';
import {
  BookOpen,
  HelpCircle,
  TrendingUp,
  Clock,
  Plus,
  FileText,
  Video,
  Image,
  Type,
  ArrowRight,
  Calendar,
} from 'lucide-react';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export default function Dashboard() {
  const { user } = useAuth();
  const { courses } = useApp();

  const recentCourses = courses.slice(0, 4);
  const stats = mockUserStats;

  const getTypeIcon = (type: string) => {
    switch (type) {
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

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'pdf':
        return 'bg-red-50 text-red-600 border border-red-100';
      case 'video':
        return 'bg-teal-50 text-teal-600 border border-teal-100';
      case 'image':
        return 'bg-emerald-50 text-emerald-600 border border-emerald-100';
      default:
        return 'bg-cyan-50 text-cyan-600 border border-cyan-100';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pt-24 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold text-slate-900">
            Bonjour, {user?.name.split(' ')[0]} !
          </h1>
          <p className="text-slate-600 mt-1">
            Voici un aperçu de votre progression et de vos activités récentes.
          </p>
        </motion.div>

        {/* Stats Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
        >
          <motion.div variants={itemVariants}>
            <Card className="hover:shadow-xl hover:shadow-teal-500/5 transition-all duration-300 border-none bg-white/60 backdrop-blur-sm">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500 mb-1 font-medium">Cours traités</p>
                    <p className="text-3xl font-bold text-slate-900">{stats.totalCourses}</p>
                  </div>
                  <div className="w-12 h-12 bg-teal-100/50 rounded-2xl flex items-center justify-center">
                    <BookOpen className="w-6 h-6 text-teal-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div variants={itemVariants}>
            <Card className="hover:shadow-xl hover:shadow-cyan-500/5 transition-all duration-300 border-none bg-white/60 backdrop-blur-sm">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500 mb-1 font-medium">QCM complétés</p>
                    <p className="text-3xl font-bold text-slate-900">{stats.totalQuizzes}</p>
                  </div>
                  <div className="w-12 h-12 bg-cyan-100/50 rounded-2xl flex items-center justify-center">
                    <HelpCircle className="w-6 h-6 text-cyan-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div variants={itemVariants}>
            <Card className="hover:shadow-lg transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500 mb-1">Score moyen</p>
                    <p className="text-3xl font-bold text-slate-900">{stats.averageScore}%</p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-green-600" />
                  </div>
                </div>
                <div className="mt-4">
                  <Progress value={stats.averageScore} className="h-2" />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div variants={itemVariants}>
            <Card className="hover:shadow-lg transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500 mb-1">Temps d'étude</p>
                    <p className="text-3xl font-bold text-slate-900">{stats.studyTime}h</p>
                  </div>
                  <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center">
                    <Clock className="w-6 h-6 text-orange-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </motion.div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Recent Courses */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="lg:col-span-2"
          >
            <Card className="border-none shadow-sm shadow-slate-200/50">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-xl">Cours récents</CardTitle>
                <Link to="/history">
                  <Button variant="ghost" size="sm" className="text-teal-600 hover:text-teal-700 hover:bg-teal-50">
                    Voir tout
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                </Link>
              </CardHeader>
              <CardContent>
                {recentCourses.length > 0 ? (
                  <div className="space-y-4">
                    {recentCourses.map((course, index) => (
                      <motion.div
                        key={course.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3, delay: index * 0.1 }}
                        className="flex items-center gap-4 p-4 rounded-2xl hover:bg-teal-50/50 transition-all cursor-pointer group border border-transparent hover:border-teal-100"
                      >
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110 ${getTypeColor(course.type)}`}>
                          {getTypeIcon(course.type)}
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-slate-900 group-hover:text-teal-700 transition-colors">
                            {course.title}
                          </h3>
                          <p className="text-sm text-slate-500 flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 ml-0.5" />
                            {new Date(course.createdAt).toLocaleDateString('fr-FR')}
                          </p>
                        </div>
                        <Link to={`/summary/${course.id}`}>
                          <Button variant="ghost" size="sm" className="rounded-xl group-hover:bg-teal-100 group-hover:text-teal-700">
                            Voir
                          </Button>
                        </Link>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-500">Aucun cours pour le moment</p>
                    <Link to="/import">
                      <Button className="mt-4 bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white shadow-lg shadow-teal-500/20 rounded-xl">
                        <Plus className="w-4 h-4 mr-2" />
                        Ajouter un cours
                      </Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Quick Actions & Goals */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <Card className="border-none shadow-sm shadow-slate-200/50 bg-white/60 backdrop-blur-sm mb-6">
              <CardHeader>
                <CardTitle className="text-xl">Actions rapides</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Link to="/import">
                  <Button className="w-full justify-start bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white shadow-lg shadow-teal-500/20 rounded-xl py-6">
                    <Plus className="w-5 h-5 mr-3" />
                    Nouveau cours
                  </Button>
                </Link>
                <Link to="/history">
                  <Button variant="outline" className="w-full justify-start rounded-xl py-6 hover:bg-teal-50 hover:text-teal-700 hover:border-teal-200 transition-all text-slate-600">
                    <BookOpen className="w-5 h-5 mr-3" />
                    Mes cours
                  </Button>
                </Link>
              </CardContent>
            </Card>

            {/* Progress Card */}
            <Card className="mt-6 border-none shadow-sm shadow-slate-200/50 bg-white/60 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="text-xl">Objectifs hebdomadaires</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-slate-600">Cours traités</span>
                    <span className="font-semibold text-teal-700">3/5</span>
                  </div>
                  <Progress value={60} className="h-2" />
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-slate-600">QCM complétés</span>
                    <span className="font-semibold text-cyan-700">4/8</span>
                  </div>
                  <Progress value={50} className="h-2" />
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-slate-600">Temps d'étude</span>
                    <span className="font-semibold text-teal-700">12/20h</span>
                  </div>
                  <Progress value={60} className="h-2" />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
