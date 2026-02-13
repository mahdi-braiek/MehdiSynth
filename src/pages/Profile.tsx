import { motion } from 'framer-motion';
import { useAuth } from '@/context/AuthContext';
import { useApp } from '@/context/AppContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
    Mail,
    Award,
    BookOpen,
    Zap,
    Clock,
    Settings as SettingsIcon,
    LogOut,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Profile() {
    const { user, logout } = useAuth();
    const { courses, quizAttempts } = useApp();

    const totalTime = '12h 45m';
    const averageScore = quizAttempts.length
        ? Math.round(
            quizAttempts.reduce((acc, curr) => acc + (curr.score / curr.totalQuestions) * 100, 0) /
            quizAttempts.length
        )
        : 0;

    return (
        <div className="min-h-screen bg-slate-50 pt-24 pb-12">
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                >
                    {/* Profile Header */}
                    <Card className="mb-8 overflow-hidden border-none shadow-xl shadow-slate-200/50">
                        <div className="h-32 bg-gradient-to-r from-teal-600 to-cyan-600 relative overflow-hidden">
                            <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20" />
                        </div>
                        <CardContent className="relative pt-0 pb-8 px-8">
                            <div className="flex flex-col sm:flex-row items-center sm:items-end -mt-16 mb-6 gap-6">
                                <Avatar className="w-32 h-32 border-4 border-white shadow-lg">
                                    <AvatarImage src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.name}`} />
                                    <AvatarFallback>{user?.name.charAt(0)}</AvatarFallback>
                                </Avatar>
                                <div className="flex-1 text-center sm:text-left mb-2">
                                    <h1 className="text-3xl font-bold text-slate-900">{user?.name}</h1>
                                    <p className="text-slate-500 flex items-center justify-center sm:justify-start gap-2">
                                        <Mail className="w-4 h-4" />
                                        {user?.email}
                                    </p>
                                </div>
                                <div className="flex gap-3 mb-2">
                                    <Link to="/settings">
                                        <Button variant="outline" className="rounded-xl hover:bg-teal-50 hover:text-teal-700 hover:border-teal-200 transition-all">
                                            <SettingsIcon className="w-4 h-4 mr-2" />
                                            Paramètres
                                        </Button>
                                    </Link>
                                    <Button variant="destructive" onClick={logout} className="rounded-xl shadow-lg shadow-red-500/10">
                                        <LogOut className="w-4 h-4 mr-2" />
                                        Déconnexion
                                    </Button>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                                <div className="flex items-center gap-4 p-4 bg-white/50 backdrop-blur-sm rounded-2xl border border-slate-100">
                                    <div className="w-12 h-12 bg-teal-100 rounded-full flex items-center justify-center">
                                        <BookOpen className="w-6 h-6 text-teal-600" />
                                    </div>
                                    <div>
                                        <p className="text-sm text-slate-500">Cours</p>
                                        <p className="text-xl font-bold text-slate-900">{courses.length}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-xl">
                                    <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                                        <Award className="w-6 h-6 text-green-600" />
                                    </div>
                                    <div>
                                        <p className="text-sm text-slate-500">Score Moyen</p>
                                        <p className="text-xl font-bold text-slate-900">{averageScore}%</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-xl">
                                    <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                                        <Clock className="w-6 h-6 text-orange-600" />
                                    </div>
                                    <div>
                                        <p className="text-sm text-slate-500">Temps d'étude</p>
                                        <p className="text-xl font-bold text-slate-900">{totalTime}</p>
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {/* Achievements */}
                        <Card className="h-full border-none shadow-sm shadow-slate-200/50 bg-white/60 backdrop-blur-sm">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Award className="w-5 h-5 text-teal-600" />
                                    Succès débloqués
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-6">
                                    {[
                                        { title: 'Premier Pas', desc: 'Créer votre premier compte', done: true },
                                        { title: 'Explorateur', desc: 'Importer 5 cours', done: courses.length >= 5 },
                                        { title: 'Erudit', desc: 'Obtenir 100% à un quiz', done: quizAttempts.some(q => q.score === q.totalQuestions) },
                                        { title: 'Assidu', desc: 'Étudier 3 jours de suite', done: false },
                                    ].map((achievement, i) => (
                                        <div key={i} className="flex items-center gap-4 group">
                                            <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${achievement.done ? 'bg-teal-100 text-teal-600' : 'bg-slate-100 text-slate-300'}`}>
                                                <Award className="w-5 h-5" />
                                            </div>
                                            <div className="flex-1">
                                                <h4 className={`font-semibold ${achievement.done ? 'text-slate-900 leading-none' : 'text-slate-400 leading-none'}`}>{achievement.title}</h4>
                                                <p className="text-sm text-slate-500 mt-1">{achievement.desc}</p>
                                            </div>
                                            {achievement.done && <Badge className="bg-teal-50 text-teal-700 border border-teal-100">Obtenu</Badge>}
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>

                        {/* Recent Activity */}
                        <Card className="h-full border-none shadow-sm shadow-slate-200/50 bg-white/60 backdrop-blur-sm">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Zap className="w-5 h-5 text-cyan-500" />
                                    Activité récente
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {courses.length > 0 ? (
                                    <div className="space-y-6">
                                        {courses.slice(0, 5).map((course) => (
                                            <div key={course.id} className="flex items-start gap-4 pb-6 border-b border-slate-100 last:border-0 last:pb-0 group cursor-pointer hover:bg-slate-50/50 p-2 -m-2 rounded-xl transition-colors">
                                                <div className="w-2 h-2 mt-2 rounded-full bg-teal-400 group-hover:scale-125 transition-transform" />
                                                <div>
                                                    <p className="text-slate-900 font-semibold text-sm">Cours importé</p>
                                                    <p className="text-xs text-slate-500 mt-1 line-clamp-1 italic">"{course.title}" a été ajouté.</p>
                                                    <p className="text-[10px] text-slate-400 mt-1 uppercase tracking-wider font-bold">{new Date(course.createdAt).toLocaleDateString('fr-FR')}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center py-8 text-slate-500">
                                        Aucune activité récente.
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </motion.div>
            </div>
        </div>
    );
}
