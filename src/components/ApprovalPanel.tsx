import { useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { User, AccessRequest, Position } from "@/types/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ApprovalRequestRow } from "./ApprovalRequestRow";
import { Button } from "./ui/button";
import { Check, X } from "lucide-react";
import { format } from "date-fns";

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

export function ApprovalPanel() {
  const { user, pendingRequests, allUsers, deletionRequests, approveUserDeletion, rejectUserDeletion } = useAuth();

  const requestsToApprove = useMemo(() => {
    if (!user) return [];

    const userHierarchy = getHierarchyByPositionSimple(user.position);
    const approvalLevel = user.canApproveUpToLevel ?? userHierarchy.canApproveUpToLevel;

    return pendingRequests
      .map(request => {
        const requester = allUsers.find(u => u.id === request.userId);
        return { ...request, requester };
      })
      .filter((request): request is AccessRequest & { requester: User } => {
        if (!request.requester) return false;
        if (request.requester.id === user.id) return false;
        const requesterHierarchy = getHierarchyByPositionSimple(request.requester.position);
        return requesterHierarchy.level <= approvalLevel;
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

  const userHierarchy = getHierarchyByPositionSimple(user.position);
  const effectiveApprovalLevel = user.canApproveUpToLevel ?? userHierarchy.canApproveUpToLevel;

  if (effectiveApprovalLevel === 0) {
    return null;
  }

  return (
    <section>
      <h2 className="text-2xl font-bold text-foreground mb-6">
        Painel de Aprovações
      </h2>
      <div className="space-y-8">
        <Card>
          <CardHeader>
            <CardTitle>Solicitações de Acesso Pendentes</CardTitle>
            <CardDescription>
              Ajuste as permissões e aprove ou rejeite as solicitações de acesso.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border overflow-x-auto">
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
                  {requestsToApprove.length > 0 ? (
                    requestsToApprove.map((request) => (
                      <ApprovalRequestRow key={request.id} request={request} />
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={4} className="h-24 text-center">
                        Nenhuma solicitação de acesso pendente.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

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
                        <TableCell>{request.targetUser?.fullName}</TableCell>
                        <TableCell>{request.requester?.fullName}</TableCell>
                        <TableCell>{format(new Date(request.createdAt), "dd/MM/yyyy HH:mm")}</TableCell>
                        <TableCell className="text-right">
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