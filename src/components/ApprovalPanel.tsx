import { useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { User, AccessRequest } from "@/types/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ApprovalRequestRow } from "./ApprovalRequestRow";
import { Button } from "./ui/button";
import { Check, X } from "lucide-react";
import { format } from "date-fns";
import { getHierarchyByPosition } from "@/lib/hierarchy";
import { ApprovalRequestCard } from "./ApprovalRequestCard"; // Importando o novo componente
import { formatPosition } from "@/lib/utils";

export function ApprovalPanel() {
  const { user, pendingRequests, allUsers, deletionRequests, approveUserDeletion, rejectUserDeletion } = useAuth();

  const requestsToApprove = useMemo(() => {
    if (!user) return [];

    const userHierarchy = getHierarchyByPosition(user.position);
    const approvalLevel = user.canApproveUpToLevel ?? userHierarchy.canApproveUpToLevel;

    return pendingRequests
      .map(request => {
        const requester = allUsers.find(u => u.id === request.userId);
        return { ...request, requester };
      })
      .filter((request): request is AccessRequest & { requester: User } => {
        if (!request.requester) return false;
        if (request.requester.id === user.id) return false;
        
        const requesterHierarchy = getHierarchyByPosition(request.requester.position);
        
        // Regra 1: O CEO (Nível 1) vê todas as solicitações pendentes.
        if (user.hierarchyLevel === 1) {
            return true;
        }
        
        // Regra 2: Outros aprovadores só veem solicitações de níveis abaixo deles (nível maior).
        // Ex: Gerente (Nível 3) só vê Nível 4, 5, 6...
        if (requesterHierarchy.level > user.hierarchyLevel) {
            // E verifica se o nível de aprovação do aprovador cobre o nível do solicitante.
            return requesterHierarchy.level <= approvalLevel;
        }
        
        return false;
      });
  }, [user, pendingRequests, allUsers]);

  const deletionRequestsToApprove = useMemo(() => {
    if (user?.position !== 'CEO') return [];
    return deletionRequests.map(request => {
      const requester = allUsers.find(u => u.id === request.requesterId);
      const targetUser = allUsers.find(u => u.id === request.targetUserId);
      return { ...request, requester, targetUser };
    }).filter(r => r.requester && r.targetUser);
  }, [user, deletionRequests, allUsers]);

  if (!user) return null;

  const userHierarchy = getHierarchyByPosition(user.position);
  const effectiveApprovalLevel = user.canApproveUpToLevel ?? userHierarchy.canApproveUpToLevel;

  // Se o usuário não pode aprovar nada E não é CEO (para ver exclusões), não mostra o painel.
  if (effectiveApprovalLevel === 0 && user.position !== 'CEO') {
    return null;
  }
  
  // Se não houver nada para aprovar, não mostra o painel.
  if (requestsToApprove.length === 0 && deletionRequestsToApprove.length === 0) {
      return null;
  }

  return (
    <section>
      <h2 className="text-2xl font-bold text-foreground mb-6">
        Painel de Aprovações
      </h2>
      <div className="space-y-8">
        {requestsToApprove.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Solicitações de Acesso Pendentes</CardTitle>
                <CardDescription>
                  Ajuste as permissões e aprove ou rejeite as solicitações de acesso.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {/* Desktop View: Table */}
                <div className="rounded-md border overflow-x-auto hidden md:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Solicitante</TableHead>
                        <TableHead className="hidden sm:table-cell">Cargo</TableHead>
                        <TableHead>Módulos Solicitados</TableHead>
                        <TableHead className="text-right">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {requestsToApprove.map((request) => (
                        <ApprovalRequestRow key={request.id} request={request} />
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Mobile View: Cards */}
                <div className="space-y-4 md:hidden">
                  {requestsToApprove.map((request) => (
                    <ApprovalRequestCard key={request.id} request={request} />
                  ))}
                </div>
              </CardContent>
            </Card>
        )}

        {user.position === 'CEO' && deletionRequestsToApprove.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Solicitações de Exclusão Pendentes</CardTitle>
              <CardDescription>
                Aprove ou rejeite as solicitações para excluir usuários permanentemente.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Usuário a ser Excluído</TableHead>
                      <TableHead>Solicitante</TableHead>
                      <TableHead>Data</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {deletionRequestsToApprove.map(request => (
                      <TableRow key={request.id}>
                        <TableCell className="whitespace-nowrap">{request.targetUser?.fullName} ({formatPosition(request.targetUser!.position)})</TableCell>
                        <TableCell className="whitespace-nowrap">{request.requester?.fullName}</TableCell>
                        <TableCell className="whitespace-nowrap">{format(new Date(request.createdAt), "dd/MM/yyyy HH:mm")}</TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          <div className="flex gap-2 justify-end">
                            <Button size="icon" variant="outline" className="text-success hover:text-success" onClick={() => approveUserDeletion(request.id)}>
                              <Check className="w-4 h-4" />
                            </Button>
                            <Button size="icon" variant="outline" className="text-destructive hover:text-destructive" onClick={() => rejectUserDeletion(request.id)}>
                              <X className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </section>
  );
}