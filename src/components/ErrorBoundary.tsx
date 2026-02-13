import { Component, type ErrorInfo, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface Props {
    children: ReactNode;
}

interface State {
    hasError: boolean;
    error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
    public state: State = {
        hasError: false,
        error: null,
    };

    public static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error };
    }

    public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error('ErrorBoundary caught an error:', error, errorInfo);
    }

    private handleReload = () => {
        window.location.reload();
    };

    private handleGoHome = () => {
        window.location.href = '/';
    };

    public render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen bg-background flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.5 }}
                        className="max-w-md w-full bg-card/10 backdrop-blur-xl rounded-3xl p-8 border border-white/20 shadow-2xl text-center"
                    >
                        <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                            className="w-20 h-20 mx-auto mb-6 bg-gradient-to-br from-red-500 to-orange-500 rounded-full flex items-center justify-center shadow-lg shadow-red-500/20"
                        >
                            <AlertTriangle className="w-10 h-10 text-white" />
                        </motion.div>

                        <h1 className="text-2xl font-bold text-foreground mb-2">
                            Oups ! Une erreur est survenue
                        </h1>
                        <p className="text-muted-foreground mb-6">
                            Quelque chose s'est mal passé. Pas de panique, vous pouvez réessayer ou retourner à l'accueil.
                        </p>

                        {this.state.error && (
                            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 mb-6 text-left">
                                <code className="text-red-500 text-sm break-all font-mono">
                                    {this.state.error.message}
                                </code>
                            </div>
                        )}

                        <div className="flex flex-col sm:flex-row gap-3 justify-center">
                            <Button
                                onClick={this.handleReload}
                                className="bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 text-white shadow-lg shadow-teal-500/20"
                            >
                                <RefreshCw className="w-4 h-4 mr-2" />
                                Réessayer
                            </Button>
                            <Button
                                onClick={this.handleGoHome}
                                variant="outline"
                            >
                                <Home className="w-4 h-4 mr-2" />
                                Accueil
                            </Button>
                        </div>
                    </motion.div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
