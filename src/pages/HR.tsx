import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Briefcase, Plus } from "lucide-react";
import { CreateEmployeeModal } from "@/components/CreateEmployeeModal";

export default function HR() {
  const { user } = useAuth();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  
  // Verifica se o usuário tem permissão de VIEW ou FULL no módulo HR para acessar a página
  const hrPermissions = user?.approvedModules.hr || [];
  const canAccessHR = hrPermissions.includes('VIEW') || hrPermissions.includes('FULL');

  if (!canAccessHR) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted p-4">
        <div className="text-center">
          <h1 className="mb-4 text-2xl font-bold">Acesso Negado</h1>
          <p className="mb-4 text-muted-foreground">
            Você não tem permissão para acessar o módulo de Recursos Humanos.
          </p>
          <Button asChild>
            <Link to="/dashboard">Voltar ao Dashboard</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
            <Briefcase className="w-6 h-6" />
            Recursos Humanos
        </h1>
        <p className="text-muted-foreground">Inicie o processo de admissão de novos colaboradores.</p>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle>Admissão de Colaborador</CardTitle>
          <CardDescription>
            Crie um novo perfil de acesso para um colaborador que está ingressando na empresa.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center text-center p-8 border-2 border-dashed rounded-lg">
            <h3 className="text-lg font-semibold mb-2">Criar Novo Perfil de Acesso</h3>
            <p className="text-muted-foreground mb-4 max-w-md">
              Ao clicar no botão abaixo, você poderá preencher os dados básicos para criar um novo usuário e senha no sistema.
            </p>
            <Button onClick={() => setIsCreateModalOpen(true)} className="gap-2">
              <Plus className="w-4 h-4" />
              Criar Novo Colaborador
            </Button>
          </div>
        </CardContent>
      </Card>

      <CreateEmployeeModal
        open={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />
    </>
  );
}