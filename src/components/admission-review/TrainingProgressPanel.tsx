import { User } from "@/types/auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useTraining } from "@/contexts/TrainingContext";
import { TrainingModuleCard } from "@/components/hr/TrainingModuleCard";
import { GraduationCap } from "lucide-react";

interface TrainingProgressPanelProps {
  user: User;
}

export function TrainingProgressPanel({ user }: TrainingProgressPanelProps) {
  const { modules, getUserProgress } = useTraining();
  const userProgress = getUserProgress(user.id);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <GraduationCap className="w-5 h-5" />
          Trilha de Capacitação
        </CardTitle>
        <CardDescription>
          Acompanhe o progresso do associado nos módulos de treinamento obrigatórios.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {modules.length > 0 ? (
            modules.map((module) => {
              const progress = userProgress.find(p => p.moduleId === module.id) || { userId: user.id, moduleId: module.id, watched: false, attempts: [] };
              return (
                <TrainingModuleCard
                  key={module.id}
                  module={module}
                  progress={progress}
                  userId={user.id}
                />
              );
            })
          ) : (
            <p className="text-sm text-muted-foreground col-span-full text-center py-8">
              Nenhum módulo de treinamento cadastrado.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}