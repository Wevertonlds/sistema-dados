import { useAuth } from "@/contexts/AuthContext";
import { UserManagementPanel } from "@/components/UserManagementPanel";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Briefcase } from "lucide-react";

export default function HR() {
  const { user } = useAuth();
  
  // Check if user has access to the HR module (VIEW permission is enough to see the panel)
  const canAccessHR = user?.approvedModules.hr;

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
        <p className="text-muted-foreground">Gerencie colaboradores e processos de admissão.</p>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle>Gerenciamento de Colaboradores</CardTitle>
          <CardDescription>
            Edite cargos, status e permissões de todos os usuários do sistema (exceto CEO).
          </CardDescription>
        </CardHeader>
        <CardContent className="min-w-0">
          <UserManagementPanel />
        </CardContent>
      </Card>
    </>
  );
}