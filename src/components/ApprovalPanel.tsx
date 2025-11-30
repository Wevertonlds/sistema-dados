import { useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { User, AccessRequest, ModuleKey } from "@/types/auth";
import { getHierarchyByPosition, MODULES } from "@/lib/hierarchy";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, X } from "lucide-react";

export function ApprovalPanel() {
  const { user, pendingRequests, approveRequest, rejectRequest, getAllUsers } = useAuth();

  const allUsers = useMemo(() => getAllUsers(), [getAllUsers]);

  const requestsToApprove = useMemo(() => {
    if (!user) return [];

    const userHierarchy = getHierarchyByPosition(user.position);
    const approvalLevel = userHierarchy.canApproveUpToLevel;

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
  if (userHierarchy.canApproveUpToLevel === 0) {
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
            Aprove ou rejeite as solicitações de acesso aos módulos.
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
                    <TableRow key={request.id}>
                      <TableCell>
                        <div className="font-medium">{request.requester.fullName}</div>
                        <div className="text-sm text-muted-foreground hidden md:inline">{request.requester.email}</div>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">{request.requester.position}</TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-2">
                          {request.requestedModules.map((reqModule: any, index: number) => {
                            const isNewFormat = typeof reqModule === 'object' && reqModule !== null && 'key' in reqModule;
                            
                            const key = isNewFormat ? reqModule.key : reqModule;
                            const permissions = isNewFormat ? reqModule.permissions : [];
                            const moduleInfo = MODULES[key as ModuleKey];

                            if (!moduleInfo) return null; // Skip rendering if module key is invalid

                            return (
                              <div key={`${key}-${index}`} className="flex items-center gap-2 flex-wrap">
                                <span className="font-medium">{moduleInfo.name}:</span>
                                {isNewFormat && permissions.length > 0 ? (
                                  permissions.map(p => <Badge key={p} variant="outline">{p}</Badge>)
                                ) : (
                                  <Badge variant="secondary">Acesso Legado</Badge>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex gap-2 justify-end">
                          <Button size="icon" variant="outline" className="text-success hover:text-success" onClick={() => approveRequest(request.id)}>
                            <Check className="w-4 h-4" />
                          </Button>
                          <Button size="icon" variant="outline" className="text-destructive hover:text-destructive" onClick={() => rejectRequest(request.id)}>
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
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