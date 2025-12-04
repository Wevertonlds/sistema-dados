import { useAuth } from "@/contexts/AuthContext";
import { TrainingProgressPanel } from "@/components/admission-review/TrainingProgressPanel";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { GraduationCap } from "lucide-react";

export default function Training() {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Minha Trilha de Aprendizado</h1>
        <p className="text-muted-foreground">
          Acompanhe seu progresso nos módulos de treinamento obrigatórios.
        </p>
      </div>
      <TrainingProgressPanel user={user} />
    </>
  );
}