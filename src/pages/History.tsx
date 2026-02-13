import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Search,
  FileText,
  Video,
  Image,
  Type,
  Calendar,
  ArrowRight,
  Trash2,
  Filter,
  BookOpen,
  HelpCircle,
} from 'lucide-react';

export default function History() {
  const { courses, quizzes, deleteCourse } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('all');

  const filteredCourses = courses.filter((course) => {
    const matchesSearch = course.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = filterType === 'all' || course.type === filterType;
    return matchesSearch && matchesType;
  });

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

  const getTypeLabel = (type: string) => {
    switch (type) {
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

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'pdf':
        return 'bg-red-50 text-red-700 border-red-100';
      case 'video':
        return 'bg-teal-50 text-teal-700 border-teal-100';
      case 'image':
        return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      default:
        return 'bg-cyan-50 text-cyan-700 border-cyan-100';
    }
  };

  const hasQuiz = (courseId: string) => {
    return quizzes.some((q) => q.courseId === courseId);
  };

  return (
    <div className="min-h-screen bg-slate-50 pt-24 pb-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold text-slate-900">Historique des cours</h1>
          <p className="text-slate-600 mt-1">
            Retrouvez tous vos cours traités et leurs résumés.
          </p>
        </motion.div>

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mb-8"
        >
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <Input
                    placeholder="Rechercher un cours..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Filter className="w-5 h-5 text-slate-400" />
                  <Select value={filterType} onValueChange={setFilterType}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Tous les types" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tous les types</SelectItem>
                      <SelectItem value="pdf">PDF</SelectItem>
                      <SelectItem value="text">Texte</SelectItem>
                      <SelectItem value="video">Vidéo</SelectItem>
                      <SelectItem value="image">Image</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Courses List */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          {filteredCourses.length > 0 ? (
            <div className="space-y-4">
              {filteredCourses.map((course, index) => (
                <motion.div
                  key={course.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.05 }}
                >
                  <Card className="hover:shadow-lg transition-shadow group">
                    <CardContent className="p-6">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                        {/* Type Icon */}
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${getTypeColor(course.type)}`}>
                          {getTypeIcon(course.type)}
                        </div>

                        {/* Course Info */}
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-slate-900 group-hover:text-teal-700 transition-colors">
                            {course.title}
                          </h3>
                          <div className="flex flex-wrap items-center gap-3 mt-1">
                            <Badge variant="outline" className={`${getTypeColor(course.type)} border`}>
                              {getTypeLabel(course.type)}
                            </Badge>
                            <span className="text-sm text-slate-500 flex items-center gap-1">
                              <Calendar className="w-4 h-4" />
                              {new Date(course.createdAt).toLocaleDateString('fr-FR')}
                            </span>
                            {hasQuiz(course.id) && (
                              <Badge className="bg-cyan-50 text-cyan-700 border border-cyan-100">
                                <HelpCircle className="w-3 h-3 mr-1" />
                                QCM disponible
                              </Badge>
                            )}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2">
                          <Link to={`/summary/${course.id}`}>
                            <Button variant="outline" size="sm" className="rounded-xl hover:bg-teal-50 hover:text-teal-700 hover:border-teal-200">
                              <BookOpen className="w-4 h-4 mr-2" />
                              Voir
                            </Button>
                          </Link>
                          {hasQuiz(course.id) && (
                            <Link to={`/quiz/${course.id}`}>
                              <Button size="sm" className="bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white shadow-lg shadow-teal-500/20 rounded-xl">
                                <HelpCircle className="w-4 h-4 mr-2" />
                                QCM
                              </Button>
                            </Link>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            onClick={(e) => {
                              e.preventDefault(); // Prevent Link navigation if wrapped
                              deleteCourse(course.id);
                            }}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <BookOpen className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-slate-900 mb-2">Aucun cours trouvé</h3>
              <p className="text-slate-600 mb-6">
                {searchQuery || filterType !== 'all'
                  ? 'Essayez de modifier vos filtres de recherche.'
                  : 'Commencez par importer votre premier cours.'}
              </p>
              <Link to="/import">
                <Button className="bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white shadow-lg shadow-teal-500/20 rounded-xl px-8 py-6">
                  Importer un cours
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
          )}
        </motion.div>

        {/* Stats */}
        {filteredCourses.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-4"
          >
            <Card className="border-none shadow-sm shadow-slate-200/50">
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold text-slate-900">{courses.length}</p>
                <p className="text-sm text-slate-500">Cours total</p>
              </CardContent>
            </Card>
            <Card className="border-none shadow-sm shadow-slate-200/50">
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold text-slate-900">
                  {courses.filter((c) => c.type === 'pdf').length}
                </p>
                <p className="text-sm text-slate-500">PDF</p>
              </CardContent>
            </Card>
            <Card className="border-none shadow-sm shadow-slate-200/50">
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold text-slate-900">
                  {courses.filter((c) => c.type === 'video').length}
                </p>
                <p className="text-sm text-slate-500">Vidéos</p>
              </CardContent>
            </Card>
            <Card className="border-none shadow-sm shadow-slate-200/50">
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold text-slate-900">{quizzes.length}</p>
                <p className="text-sm text-slate-500">QCM générés</p>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>
    </div>
  );
}
