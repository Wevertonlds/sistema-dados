import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { UserPlus, Briefcase, Store, Package } from "lucide-react";
import { InitiateAdmissionModal } from "@/components/hr/InitiateAdmissionModal";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StoreManagementContent } from "@/components/hr/StoreManagementContent";
import { ModuleManagementContent } from "@/components/hr/ModuleManagementContent";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function HRManagement() {
  const { user } = useAuth();
  const [isInitiateModalOpen, setIsInitiateModalOpen] = useState(false);

  // Apenas CEO e DIRETOR podem iniciar admissão (simulando RH)
  const canInitiateAdmission = user?.position === 'CEO' || user?.position === 'DIRETOR';
  const isCEO = user?.position === 'CEO';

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
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Recursos Humanos</h1>
        <p className="text-muted-foreground">Gerencie o ciclo de vida dos colaboradores e a infraestrutura de lojas/módulos.</p>
      </div>
      
      <Tabs defaultValue="admission">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 lg:w-auto h-auto">
          <TabsTrigger value="admission" className="gap-2">
            <Briefcase className="w-4 h-4" />
            Admissão
          </TabsTrigger>
          <TabsTrigger value="stores" className="gap-2">
            <Store className="w-4 h-4" />
            Gerenciar Lojas
          </TabsTrigger>
          {isCEO && (
            <TabsTrigger value="modules" className="gap-2">
              <Package className="w-4 h-4" />
              Gerenciar Módulos
            </TabsTrigger>
          )}
        </TabsList>
        
        <TabsContent value="admission" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Início de Processos</CardTitle>
                <CardDescription>Crie novos usuários e inicie o processo de admissão.</CardDescription>
              </div>
              <Button onClick={() => setIsInitiateModalOpen(true)} className="gap-2">
                <UserPlus className="w-4 h-4" />
                Nova Admissão
              </Button>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Use o botão "Nova Admissão" para criar um novo perfil de acesso no sistema.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="stores" className="mt-4">
          <StoreManagementContent />
        </TabsContent>
        
        {isCEO && (
          <TabsContent value="modules" className="mt-4">
            <ModuleManagementContent />
          </TabsContent>
        )}
      </Tabs>

      <InitiateAdmissionModal
        open={isInitiateModalOpen}
        onClose={() => setIsInitiateModalOpen(false)}
      />
    </>
  );
}