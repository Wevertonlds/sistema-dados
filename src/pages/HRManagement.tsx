import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { UserPlus } from "lucide-react";
import { InitiateAdmissionModal } from "@/components/hr/InitiateAdmissionModal";

export default function HRManagement() {
  const { user } = useAuth();
  const [isInitiateModalOpen, setIsInitiateModalOpen] = useState(false);

  // Apenas CEO e DIRETOR podem iniciar admissão (simulando RH)
  const canInitiateAdmission = user?.position === 'CEO' || user?.position === 'DIRETOR';

  if (!canInitiateAdmission) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted p-4">
        <div className="text-center">
          <h1 className="mb-4 text-2xl font-bold">Acesso Negado</h1>
          <p className="mb-4 text-muted-foreground">
            Você não tem permissão para acessar esta página.
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Recursos Humanos</h1>
        <Button onClick={() => setIsInitiateModalOpen(true)} className="gap-2">
          <UserPlus className="w-4 h-4" />
          Nova Admissão
        </Button>
      </div>
      
      <div className="p-8 border rounded-lg bg-card">
        <h2 className="text-xl font-semibold mb-4">Início de Processos</h2>
        <p className="text-muted-foreground">
          Use o botão "Nova Admissão" para iniciar o processo de onboarding de um novo colaborador e gerar o código de convite.
        </p>
      </div>

      <InitiateAdmissionModal
        open={isInitiateModalOpen}
        onClose={() => setIsInitiateModalOpen(false)}
      />
    </>
  );
}