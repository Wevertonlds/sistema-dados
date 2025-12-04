import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { History, Users, Trash2, MessageSquare, FileText } from "lucide-react";
import { RequestHistoryPanel } from "@/components/RequestHistoryPanel";
import { UserManagementPanel } from "@/components/UserManagementPanel";
import { DeletionRequestPanel } from "@/components/DeletionRequestPanel";
import { useAuth } from "@/contexts/AuthContext";
import { ConfirmDeletionPanel } from "@/components/ConfirmDeletionPanel";
import { DeletionRequestHistoryPanel } from "@/components/DeletionRequestHistoryPanel";
import { Separator } from "@/components/ui/separator";
import { ChatManagementPanel } from "@/components/ChatManagementPanel";
import { AuditLogPanel } from "@/components/AuditLogPanel";

export default function Management() {
  const { user } = useAuth();
  const canInitiateDeletion = user?.canDeleteUsers;
  const canManageChat = user?.position === 'CEO'; // Apenas CEO pode gerenciar o chat
  const canViewLogs = user?.approvedModules.audit_log; // Usando a permissão do módulo

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Painel de Gerenciamento</h1>
        <p className="text-muted-foreground">Gerencie usuários, solicitações e exclusões.</p>
      </div>
      <Tabs defaultValue="history">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:w-auto lg:grid-cols-5 h-auto">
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
          {canViewLogs && (
            <TabsTrigger value="audit-log">
              <FileText className="w-4 h-4 mr-2" />
              Logs de Auditoria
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
            <CardContent className="min-w-0">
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
            <CardContent className="min-w-0">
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
              <CardContent className="min-w-0">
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
              <CardContent className="min-w-0">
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
              <CardContent className="min-w-0">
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
              <CardContent className="min-w-0">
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
              <CardContent className="min-w-0">
                <DeletionRequestHistoryPanel />
              </CardContent>
            </Card>
          </TabsContent>
        )}
        {canViewLogs && (
          <TabsContent value="audit-log">
            <Card>
              <AuditLogPanel />
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </>
  );
}