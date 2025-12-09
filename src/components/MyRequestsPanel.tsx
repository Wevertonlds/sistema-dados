import { useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useChat } from "@/contexts/ChatContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";
import { User } from "@/types/auth";
import { Button } from "@/components/ui/button";
import { MessageSquare } from "lucide-react";
import { getHierarchyByPosition, MODULES } from "@/lib/hierarchy";
import { formatPosition } from "@/lib/utils";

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
          const requesterHierarchy = getHierarchyByPosition(user.position);
          pendingWith = allUsers.filter(approver => {
            if (approver.id === user.id) return false; // Cannot be pending with self
            const approverHierarchy = getHierarchyByPosition(approver.position);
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
    <TooltipProvider>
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
            {/* Desktop View: Table */}
            <div className="rounded-md border hidden md:block">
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
                            {(request.requestedModules || []).map((req, index) => {
                              const module = MODULES[req.moduleKey];
                              const uniqueKey = `${request.id}-${req.moduleKey}-${index}`;
                              return (
                                  <Tooltip key={uniqueKey}>
                                      <TooltipTrigger asChild>
                                          <Badge variant="outline">
                                              {module?.name || req.moduleKey} ({req.permissionLevel})
                                          </Badge>
                                      </TooltipTrigger>
                                      <TooltipContent>
                                          {module?.description || 'Módulo desconhecido'}
                                      </TooltipContent>
                                  </Tooltip>
                              );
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
                                    {request.pendingWith.map(approver => <li key={approver.id}>{approver.fullName} ({formatPosition(approver.position)})</li>)}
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

            {/* Mobile View: Cards */}
            <div className="space-y-4 md:hidden">
              {myRequests.length > 0 ? (
                myRequests.map(request => (
                  <Card key={request.id} className="p-4 space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-sm text-muted-foreground">{format(new Date(request.createdAt), "dd/MM/yyyy HH:mm")}</p>
                        <Badge variant={getStatusVariant(request.status)} className="mt-1">
                          {getStatusLabel(request.status)}
                        </Badge>
                      </div>
                      <div className="text-right">
                        {request.status === 'pending' && (
                          <div className="flex items-center gap-2">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="text-sm text-muted-foreground cursor-pointer">
                                  {request.pendingWith.length > 0 ? `Pendente com ${request.pendingWith[0].fullName}` : 'Aguardando'}
                                  {request.pendingWith.length > 1 && ` e +${request.pendingWith.length - 1}`}
                                </span>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Aprovação por:</p>
                                <ul className="list-disc pl-4">
                                  {request.pendingWith.map(approver => <li key={approver.id}>{approver.fullName} ({formatPosition(approver.position)})</li>)}
                                </ul>
                              </TooltipContent>
                            </Tooltip>
                          </div>
                        )}
                        {request.status === 'approved' && <p className="text-sm">Aprovado por {request.approver?.fullName || 'N/A'}</p>}
                        {request.status === 'rejected' && <p className="text-sm">Rejeitado por {request.approver?.fullName || 'N/A'}</p>}
                      </div>
                    </div>
                    <div>
                      <p className="font-semibold text-sm">Módulos Solicitados:</p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {(request.requestedModules || []).map((req, index) => {
                          const module = MODULES[req.moduleKey];
                          const uniqueKey = `${request.id}-mob-${req.moduleKey}-${index}`;
                          return (
                            <Tooltip key={uniqueKey}>
                              <TooltipTrigger asChild>
                                <Badge variant="outline">
                                  {module?.name || req.moduleKey} ({req.permissionLevel})
                                </Badge>
                              </TooltipTrigger>
                              <TooltipContent>
                                {module?.description || 'Módulo desconhecido'}
                              </TooltipContent>
                            </Tooltip>
                          );
                        })}
                      </div>
                    </div>
                  </Card>
                ))
              ) : (
                <div className="text-center py-10 text-muted-foreground">
                  Você ainda não fez nenhuma solicitação de acesso.
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </section>
    </TooltipProvider>
  );
}