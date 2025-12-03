import { useState, useMemo } from "react";
import { TrainingModule, UserTrainingProgress, UserQuizAttempt } from "@/types/hr";
import { useTraining } from "@/contexts/TrainingContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Video, CheckCircle, FileText, Award, Clock, Download } from "lucide-react";
import { format } from "date-fns";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface TrainingModuleCardProps {
  module: TrainingModule;
  progress: UserTrainingProgress;
  userId: string;
}

// Componente para simular a visualização do vídeo
function VideoViewer({ videoUrl, onWatched }: { videoUrl: string, onWatched: () => void }) {
    const [isWatched, setIsWatched] = useState(false);

    const handleWatch = () => {
        setIsWatched(true);
        onWatched();
    };

    return (
        <div className="space-y-3">
            <div className="aspect-video w-full bg-black rounded-md overflow-hidden">
                <iframe
                    className="w-full h-full"
                    src={videoUrl}
                    title={videoUrl}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                ></iframe>
            </div>
            {!isWatched && (
                <Button onClick={handleWatch} className="w-full gap-2">
                    <CheckCircle className="w-4 h-4" />
                    Marcar como Assistido
                </Button>
            )}
        </div>
    );
}

// Componente para simular a prova
function QuizSimulator({ moduleId, requiredScore, onSubmit }: { moduleId: string, requiredScore: number, onSubmit: (score: number) => void }) {
    const [scoreInput, setScoreInput] = useState(0);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSimulateSubmit = () => {
        setIsSubmitting(true);
        // Simula um score aleatório para fins de demonstração
        const simulatedScore = Math.floor(Math.random() * (100 - 50 + 1)) + 50; 
        
        setTimeout(() => {
            onSubmit(simulatedScore);
            setIsSubmitting(false);
        }, 1500);
    };

    return (
        <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
                Pontuação mínima para aprovação: <span className="font-semibold text-primary">{requiredScore}%</span>
            </p>
            <Button onClick={handleSimulateSubmit} disabled={isSubmitting} className="w-full gap-2">
                {isSubmitting ? "Processando..." : "Simular Prova"}
            </Button>
        </div>
    );
}


export function TrainingModuleCard({ module, progress, userId }: TrainingModuleCardProps) {
  const { markVideoWatched, submitQuizAttempt, issueCertificate } = useTraining();

  const hasPassed = progress.attempts.some(a => a.passed);
  const canIssueCertificate = hasPassed && !progress.certificate;
  const totalAttempts = progress.attempts.length;

  const completionPercentage = useMemo(() => {
    let percentage = 0;
    if (progress.watched) percentage += 50;
    if (hasPassed) percentage += 50;
    return percentage;
  }, [progress.watched, hasPassed]);

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <CardTitle className="text-lg">{module.title}</CardTitle>
        <CardDescription>{module.description}</CardDescription>
      </CardHeader>
      <CardContent className="flex-1 space-y-4">
        <Progress value={completionPercentage} className="h-2" />
        <div className="flex justify-between text-sm font-medium">
            <span>Progresso:</span>
            <span className={cn(completionPercentage === 100 ? "text-success" : "text-primary")}>{completionPercentage}% Concluído</span>
        </div>

        {/* Status Steps */}
        <div className="space-y-2">
            <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm">
                    <Video className="w-4 h-4 text-muted-foreground" />
                    Assistir ao Vídeo
                </span>
                <Badge variant={progress.watched ? "default" : "secondary"}>
                    {progress.watched ? "Concluído" : "Pendente"}
                </Badge>
            </div>
            <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm">
                    <FileText className="w-4 h-4 text-muted-foreground" />
                    Concluir Prova
                </span>
                <Badge variant={hasPassed ? "default" : "secondary"}>
                    {hasPassed ? "Aprovado" : "Pendente"}
                </Badge>
            </div>
        </div>
      </CardContent>
      <CardFooter className="flex flex-col gap-2 pt-4 border-t">
        
        {/* Ações */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
            <Dialog>
                <DialogTrigger asChild>
                    <Button variant="outline" className="gap-2">
                        <Video className="w-4 h-4" />
                        Ver Conteúdo
                    </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-3xl">
                    <DialogHeader>
                        <DialogTitle>{module.title}</DialogTitle>
                        <DialogDescription>Assista ao vídeo para liberar a prova.</DialogDescription>
                    </DialogHeader>
                    <VideoViewer 
                        videoUrl={module.videoUrl} 
                        onWatched={() => markVideoWatched(userId, module.id)} 
                    />
                </DialogContent>
            </Dialog>

            <Dialog>
                <DialogTrigger asChild>
                    <Button disabled={!progress.watched} className="gap-2">
                        <FileText className="w-4 h-4" />
                        Fazer Prova
                    </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Prova: {module.title}</DialogTitle>
                        <DialogDescription>Simulação de prova de múltipla escolha.</DialogDescription>
                    </DialogHeader>
                    <QuizSimulator 
                        moduleId={module.id}
                        requiredScore={module.requiredScore}
                        onSubmit={(score) => submitQuizAttempt(userId, module.id, score)}
                    />
                </DialogContent>
            </Dialog>
        </div>

        {/* Certificado e Histórico de Tentativas */}
        <div className="flex flex-col gap-2 w-full pt-2">
            {progress.certificate ? (
                <Button variant="success" className="gap-2" asChild>
                    <a href={progress.certificate.certificateUrl} target="_blank" rel="noopener noreferrer">
                        <Download className="w-4 h-4" />
                        Certificado Emitido
                    </a>
                </Button>
            ) : (
                <Button 
                    variant="secondary" 
                    disabled={!canIssueCertificate} 
                    onClick={() => issueCertificate(userId, module.id)}
                    className="gap-2"
                >
                    <Award className="w-4 h-4" />
                    Emitir Certificado
                </Button>
            )}
            
            {totalAttempts > 0 && (
                <Dialog>
                    <DialogTrigger asChild>
                        <Button variant="link" size="sm" className="gap-1 text-xs p-0 h-auto">
                            <Clock className="w-3 h-3" />
                            Ver {totalAttempts} Tentativa(s)
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle>Histórico de Provas</DialogTitle>
                        </DialogHeader>
                        <ScrollArea className="h-64">
                            <div className="space-y-3 pr-4">
                                {progress.attempts.map((attempt, index) => (
                                    <div key={attempt.id} className="p-3 border rounded-md flex justify-between items-center">
                                        <div>
                                            <p className="font-medium">Tentativa {totalAttempts - index}</p>
                                            <p className="text-xs text-muted-foreground">{format(new Date(attempt.attemptDate), "dd/MM/yyyy HH:mm")}</p>
                                        </div>
                                        <Badge variant={attempt.passed ? "success" : "destructive"}>
                                            {attempt.score}% ({attempt.passed ? "Aprovado" : "Reprovado"})
                                        </Badge>
                                    </div>
                                ))}
                            </div>
                        </ScrollArea>
                    </DialogContent>
                </Dialog>
            )}
        </div>
      </CardFooter>
    </Card>
  );
}