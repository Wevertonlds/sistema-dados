import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, History, Users, Trash2, MessageSquare } from "lucide-react";
import { RequestHistoryPanel } from "@/components/RequestHistoryPanel";
import { UserManagementPanel } from "@/components/UserManagementPanel";
import { DeletionRequestPanel } from "@/components/DeletionRequestPanel";
import { useAuth } from "@/contexts/AuthContext";
import { ConfirmDeletionPanel } from "@/components/ConfirmDeletionPanel";
import { DeletionRequestHistoryPanel } from "@/components/DeletionRequestHistoryPanel";
import { Separator } from "@/components/ui/separator";
import { ChatManagementPanel } from "@/components/ChatManagementPanel";

export default function Management() {
  const { user } = useAuth();
  const canInitiateDeletion = user?.canDeleteUsers;
  const canManageChat = user?.position === 'CEO'; // Apenas CEO pode gerenciar o chat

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
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 md:w-auto md:grid-cols-4 h-auto">
            <TabsTrigger value="history">
              <History className="w-4 h-4 mr-2" />
              Histórico de Solicitações
            </TabsTrigger>
            <TabsTrigger value="users">
              <Users className="w-4 h-4 mr-2" />
              Gerenciar Usuários
            </TabsTrigger>
            {canManageChat && (
              <TabsTrigger value="chat">
                <MessageSquare className="w-4 h-4 mr-2" />
                Gerenciar Chat
              </TabsTrigger>
            )}
            {(user?.position === 'CEO' || canInitiateDeletion) && (
              <TabsTrigger value="deletions">
                <Trash2 className="w-4 h-4 mr-2" />
                Exclusões
              </TabsTrigger>
            )}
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
          {canManageChat && (
            <TabsContent value="chat">
              <Card>
                <CardHeader>
                  <CardTitle>Gerenciamento de Chat</CardTitle>
                  <CardDescription>
                    Ative ou desative o acesso ao sistema de chat para usuários individuais.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ChatManagementPanel />
                </CardContent>
              </Card>
            </TabsContent>
          )}
          {user?.position === 'CEO' && (
            <TabsContent value="deletions">
              <Card>
                <CardHeader>
                  <CardTitle>Solicitações de Exclusão Pendentes</CardTitle>
                  <CardDescription>
                    Aprove ou rejeite as solicitações para excluir usuários permanentemente.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <DeletionRequestPanel />
                </CardContent>
              </Card>
              <Separator className="my-8" />
              <Card>
                <CardHeader>
                  <CardTitle>Histórico de Solicitações de Exclusão</CardTitle>
                  <CardDescription>
                    Visualize todas as solicitações de exclusão, incluindo as concluídas e rejeitadas.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <DeletionRequestHistoryPanel />
                </CardContent>
              </Card>
            </TabsContent>
          )}
          {canInitiateDeletion && user?.position !== 'CEO' && (
            <TabsContent value="deletions">
              <Card>
                <CardHeader>
                  <CardTitle>Confirmar Exclusões</CardTitle>
                  <CardDescription>
                    Exclusões de usuários que foram aprovadas pelo CEO e aguardam sua confirmação final.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ConfirmDeletionPanel />
                </CardContent>
              </Card>
              <Separator className="my-8" />
              <Card>
                <CardHeader>
                  <CardTitle>Seu Histórico de Solicitações de Exclusão</CardTitle>
                  <CardDescription>
                    Visualize todas as solicitações de exclusão que você iniciou.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <DeletionRequestHistoryPanel />
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>
      </div>
    </div>
  );
}