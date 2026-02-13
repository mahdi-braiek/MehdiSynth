import { motion } from 'framer-motion';
import { useApp } from '@/context/AppContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Moon,
    Bell,
    Palette,
    ArrowLeft
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Settings() {
    const navigate = useNavigate();
    const { language, setLanguage, difficulty, setDifficulty, summaryFormat, setSummaryFormat, quizQuestionCount, setQuizQuestionCount } = useApp();

    return (
        <div className="min-h-screen bg-slate-50 pt-24 pb-12">
            <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                >
                    <div className="flex items-center gap-4 mb-8">
                        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
                            <ArrowLeft className="w-5 h-5" />
                        </Button>
                        <div>
                            <h1 className="text-3xl font-bold text-slate-900">Paramètres</h1>
                            <p className="text-slate-600">Gérez vos préférences et la configuration de l'application</p>
                        </div>
                    </div>

                    <div className="space-y-6">
                        {/* General Preferences */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Palette className="w-5 h-5 text-teal-600" />
                                    Préférences d'apprentissage
                                </CardTitle>
                                <CardDescription>
                                    Personnalisez la façon dont MehdiSynth génère vos contenus.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="flex items-center justify-between">
                                    <div className="space-y-0.5">
                                        <Label className="text-base">Langue par défaut</Label>
                                        <p className="text-sm text-muted-foreground">
                                            Langue utilisée pour les résumés et l'interface.
                                        </p>
                                    </div>
                                    <Select value={language} onValueChange={(v: any) => setLanguage(v)}>
                                        <SelectTrigger className="w-[180px]">
                                            <SelectValue placeholder="Sélectionner" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="fr">Français</SelectItem>
                                            <SelectItem value="en">English</SelectItem>
                                            <SelectItem value="es">Español</SelectItem>
                                            <SelectItem value="de">Deutsch</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="space-y-0.5">
                                        <Label className="text-base">Niveau de difficulté</Label>
                                        <p className="text-sm text-muted-foreground">
                                            Complexité des résumés et des quiz générés.
                                        </p>
                                    </div>
                                    <Select value={difficulty} onValueChange={(v: any) => setDifficulty(v)}>
                                        <SelectTrigger className="w-[180px]">
                                            <SelectValue placeholder="Sélectionner" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="easy">Débutant</SelectItem>
                                            <SelectItem value="medium">Intermédiaire</SelectItem>
                                            <SelectItem value="hard">Expert</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="space-y-0.5">
                                        <Label className="text-base">Format de résumé</Label>
                                        <p className="text-sm text-muted-foreground">
                                            Style par défaut des résumés générés.
                                        </p>
                                    </div>
                                    <Select value={summaryFormat} onValueChange={(v: any) => setSummaryFormat(v)}>
                                        <SelectTrigger className="w-[180px]">
                                            <SelectValue placeholder="Sélectionner" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="structured">Structuré</SelectItem>
                                            <SelectItem value="bullet">Liste à puces</SelectItem>
                                            <SelectItem value="detailed">Détaillé</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-base">Nombre de questions (QCM)</Label>
                                    <p className="text-sm text-muted-foreground">
                                        Choisissez entre 10 et 20 questions.
                                    </p>
                                    <div className="flex items-center gap-4">
                                        <div className="w-full">
                                            <Slider
                                                min={10}
                                                max={20}
                                                step={1}
                                                value={[quizQuestionCount]}
                                                onValueChange={(value) => setQuizQuestionCount(value[0] ?? 10)}
                                            />
                                        </div>
                                        <div className="w-10 text-right font-semibold text-slate-700">
                                            {quizQuestionCount}
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Notification Settings */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Bell className="w-5 h-5 text-cyan-600" />
                                    Notifications
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="flex items-center justify-between">
                                    <div className="space-y-0.5">
                                        <Label className="text-base">Rappels d'étude</Label>
                                        <p className="text-sm text-muted-foreground">
                                            Recevoir des notifications pour maintenir votre rythme.
                                        </p>
                                    </div>
                                    <Switch defaultChecked />
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="space-y-0.5">
                                        <Label className="text-base">Nouveautés produit</Label>
                                        <p className="text-sm text-muted-foreground">
                                            Être informé des nouvelles fonctionnalités MehdiSynth.
                                        </p>
                                    </div>
                                    <Switch />
                                </div>
                            </CardContent>
                        </Card>

                        {/* Appearance */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Moon className="w-5 h-5 text-slate-600" />
                                    Apparence
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="flex items-center justify-between">
                                    <div className="space-y-0.5">
                                        <Label className="text-base">Mode Sombre</Label>
                                        <p className="text-sm text-muted-foreground">
                                            Basculer entre le thème clair et sombre.
                                        </p>
                                    </div>
                                    <Switch />
                                </div>
                            </CardContent>
                        </Card>

                        <div className="flex justify-end gap-4">
                            <Button variant="outline" className="rounded-xl" onClick={() => navigate(-1)}>Annuler</Button>
                            <Button className="bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white shadow-lg shadow-teal-500/20 rounded-xl px-8">Enregistrer les modifications</Button>
                        </div>

                    </div>
                </motion.div>
            </div>
        </div>
    );
}

