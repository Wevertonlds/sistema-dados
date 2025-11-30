import { useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useChat } from "@/contexts/ChatContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { User, Position } from "@/types/auth";
import { Button } from "@/components/ui/button";
import { MessageSquare } from "lucide-react";

// Definições de Hierarquia Simplificadas (Temporárias)
const HIERARCHY_LEVELS_SIMPLE = {
  CEO: { level: 1, canApproveUpToLevel: 8 },
  DIRETOR: { level: 2, canApproveUpToLevel: 7 },
  GERENTE: { level: 3, canApproveUpToLevel: 6 },
  SUB_GERENTE: { level: 4, canApproveUpToLevel: 5 },
  INSPETOR: { level: 5, canApproveUpToLevel: 4 },
  VENDEDOR: { level: 6, canApproveUpToLevel: 3 },
  ENTREGADOR: { level: 7, canApproveUpToLevel: 2 },
  ANALISTA: { level: 8, canApproveUpToLevel: 2 },
};

function getHierarchyByPositionSimple(position: Position) {
    return HIERARCHY_LEVELS_SIMPLE[position] || { level: 99, canApproveUpToLevel: 0 };
}

export function MyRequestsPanel() {
  const { user, allRequests, allUsers } = useAuth();
  const { openChat } = useChat();

  const myRequests = useMemo(() => {
    if (!user) return [];

    return allRequests
      .filter(req => req.userId === user.id)
      .map(request => {
        let pendingWith: User[] = [];
        if (request.status === 'pending') {
          const requesterHierarchy = getHierarchyByPositionSimple(user.position);
          pendingWith = allUsers.filter(approver => {
            if (approver.id === user.id) return false; // Cannot be pending with self
            const approverHierarchy = getHierarchyByPositionSimple(approver.position);
            const effectiveApprovalLevel = approver.canApproveUpToLevel ?? approverHierarchy.canApproveUpToLevel;
            return requesterHierarchy.level <= effectiveApprovalLevel;
          });
        }
        
        const approver = request.approvedBy ? allUsers.find(u => u.id === request.approvedBy) : null;

        return { ...request, pendingWith, approver };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [user, allRequests, allUsers]);

  const getStatusVariant = (status: string) => {
    switch (status) {
      case "approved": return "default";
      case "rejected": return "destructive";
      case "pending": return "secondary";
      default: return "outline";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "approved": return "Aprovada";
      case "rejected": return "Rejeitada";
      case "pending": return "Pendente";
      default: return status;
    }
  };

  const handleOpenChat = (approver: User) => {
    openChat(approver.id, approver.fullName);
  };

  return (
    <section>
      <h2 className="text-2xl font-bold text-foreground mb-6">
        Minhas Solicitações
      </h2>
      <Card>
        <CardHeader>
          <CardTitle>Histórico de Solicitações de Acesso</CardTitle>
          <CardDescription>
            Acompanhe o status de todas as suas solicitações de acesso a módulos.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Módulos</TableHead>
                  <TableHead>Andamento</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {myRequests.length > 0 ? (
                  myRequests.map(request => (
                    <TableRow key={request.id}>
                      <TableCell>{format(new Date(request.createdAt), "dd/MM/yyyy HH:mm")}</TableCell>
                      <TableCell>
                        <Badge variant={getStatusVariant(request.status)}>
                          {getStatusLabel(request.status)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {(request.requestedModules || []).map((moduleKey, index) => {
                            const uniqueKey = `${request.id}-${moduleKey}-${index}`;
                            return <Badge key={uniqueKey} variant="outline">{moduleKey}</Badge>;
                          })}
                        </div>
                      </TableCell>
                      <TableCell>
                        {request.status === 'pending' && (
                          <div className="flex items-center gap-2">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="text-sm text-muted-foreground cursor-pointer">
                                  {request.pendingWith.length > 0 ? `Pendente com ${request.pendingWith[0].fullName}` : 'Aguardando aprovador'}
                                  {request.pendingWith.length > 1 && ` e +${request.pendingWith.length - 1}`}
                                </span>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Aprovação necessária por:</p>
                                <ul className="list-disc pl-4">
                                  {request.pendingWith.map(approver => <li key={approver.id}>{approver.fullName} ({approver.position})</li>)}
                                </ul>
                              </TooltipContent>
                            </Tooltip>
                            {request.pendingWith.length > 0 && (
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <Button 
                                            variant="ghost" 
                                            size="icon" 
                                            className="h-7 w-7 text-primary"
                                            onClick={() => handleOpenChat(request.pendingWith[0])}
                                        >
                                            <MessageSquare className="w-4 h-4" />
                                        </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        Iniciar Chat com {request.pendingWith[0].fullName}
                                    </TooltipContent>
                                </Tooltip>
                            )}
                          </div>
                        )}
                        {request.status === 'approved' && `Aprovado por ${request.approver?.fullName || 'N/A'}`}
                        {request.status === 'rejected' && `Rejeitado por ${request.approver?.fullName || 'N/A'}`}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center">
                      Você ainda não fez nenhuma solicitação de acesso.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}