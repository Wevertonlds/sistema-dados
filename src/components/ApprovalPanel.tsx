import { useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { User, AccessRequest } from "@/types/auth";
import { getHierarchyByPosition } from "@/lib/hierarchy";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ApprovalRequestRow } from "./ApprovalRequestRow";

export function ApprovalPanel() {
  const { user, pendingRequests, allUsers } = useAuth();

  const requestsToApprove = useMemo(() => {
    if (!user) return [];

    const approvalLevel = user.canApproveUpToLevel ?? getHierarchyByPosition(user.position).canApproveUpToLevel;

    return pendingRequests
      .map(request => {
        const requester = allUsers.find(u => u.id === request.userId);
        return { ...request, requester };
      })
      .filter((request): request is AccessRequest & { requester: User } => {
        if (!request.requester) return false;
        if (request.requester.id === user.id) return false;
        return request.requester.hierarchyLevel <= approvalLevel;
      });
  }, [user, pendingRequests, allUsers]);

  if (!user) return null;

  const userHierarchy = getHierarchyByPosition(user.position);
  const effectiveApprovalLevel = user.canApproveUpToLevel ?? userHierarchy.canApproveUpToLevel;

  if (effectiveApprovalLevel === 0) {
    return null;
  }

  return (
    <section>
      <h2 className="text-2xl font-bold text-foreground mb-6">
        Painel de Aprovações
      </h2>
      <Card>
        <CardHeader>
          <CardTitle>Solicitações Pendentes</CardTitle>
          <CardDescription>
            Ajuste as permissões e aprove ou rejeite as solicitações de acesso.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Solicitante</TableHead>
                  <TableHead className="hidden sm:table-cell">Cargo</TableHead>
                  <TableHead>Módulos e Permissões</TableHead>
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
                      Nenhuma solicitação pendente para sua aprovação.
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