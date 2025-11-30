import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, History, Users } from "lucide-react";
import { RequestHistoryPanel } from "@/components/RequestHistoryPanel";
import { UserManagementPanel } from "@/components/UserManagementPanel";

export default function Management() {
  return (
    <div className="min-h-screen bg-muted/40 p-4 sm:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <Button asChild variant="outline" size="sm" className="gap-2">
            <Link to="/dashboard">
              <ArrowLeft className="w-4 h-4" />
              Voltar ao Dashboard
            </Link>
          </Button>
        </div>

        <Tabs defaultValue="history">
          <TabsList className="grid w-full grid-cols-2 md:w-[400px]">
            <TabsTrigger value="history">
              <History className="w-4 h-4 mr-2" />
              Histórico de Solicitações
            </TabsTrigger>
            <TabsTrigger value="users">
              <Users className="w-4 h-4 mr-2" />
              Gerenciar Usuários
            </TabsTrigger>
          </TabsList>
          <TabsContent value="history">
            <Card>
              <CardHeader>
                <CardTitle>Histórico de Solicitações</CardTitle>
                <CardDescription>
                  Visualize todas as solicitações de acesso, incluindo as aprovadas e rejeitadas.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <RequestHistoryPanel />
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="users">
            <Card>
              <CardHeader>
                <CardTitle>Gerenciamento de Usuários</CardTitle>
                <CardDescription>
                  Edite cargos, status e permissões de todos os usuários do sistema.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <UserManagementPanel />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}