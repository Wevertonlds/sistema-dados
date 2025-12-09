import { useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { AccessRequest } from "@/types/auth";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";
import { MODULES } from "@/lib/hierarchy";

export function RequestHistoryPanel() {
  const { allRequests, allUsers } = useAuth();

  const requestsWithDetails = useMemo(() => {
    return allRequests.map(request => {
      const requester = allUsers.find(u => u.id === request.userId);
      const approver = request.approvedBy ? allUsers.find(u => u.id === request.approvedBy) : null;
      return { ...request, requester, approver };
    }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [allRequests, allUsers]);

  const getStatusVariant = (status: AccessRequest["status"]) => {
    switch (status) {
      case "approved":
        return "default";
      case "rejected":
        return "destructive";
      case "pending":
        return "secondary";
      default:
        return "outline";
    }
  };

  const getStatusLabel = (status: AccessRequest["status"]) => {
    switch (status) {
      case "approved":
        return "Aprovada";
      case "rejected":
        return "Rejeitada";
      case "pending":
        return "Pendente";
      default:
        return status;
    }
  };

  return (
    <TooltipProvider>
      {/* Desktop View */}
      <div className="rounded-md border overflow-x-auto hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Solicitante</TableHead>
              <TableHead>Data</TableHead>
              <TableHead>Solicitação</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Aprovador</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {requestsWithDetails.length > 0 ? (
              requestsWithDetails.map(request => (
                <TableRow key={request.id}>
                  <TableCell>{request.requester?.fullName || "Usuário não encontrado"}</TableCell>
                  <TableCell>{format(new Date(request.createdAt), "dd/MM/yyyy HH:mm")}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1 max-w-xs">
                      {(request.requestedModules || []).map((req, index) => {
                        const module = MODULES[req.moduleKey];
                        const uniqueKey = `${request.id}-${req.moduleKey}-${index}`;
                        const permissions = req.permissionLevels.join(', ');
                        return (
                            <Tooltip key={uniqueKey}>
                                <TooltipTrigger asChild>
                                    <Badge variant="outline" className="cursor-default">
                                        {module?.name || req.moduleKey}
                                    </Badge>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p className="font-medium">{module?.name || req.moduleKey}</p>
                                    <p className="text-sm text-muted-foreground">Permissões: {permissions}</p>
                                </TooltipContent>
                            </Tooltip>
                        );
                      })}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={getStatusVariant(request.status)}>{getStatusLabel(request.status)}</Badge>
                  </TableCell>
                  <TableCell>{request.approver?.fullName || "N/A"}</TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">
                  Nenhuma solicitação encontrada.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Mobile View */}
      <div className="space-y-4 md:hidden">
        {requestsWithDetails.length > 0 ? (
          requestsWithDetails.map(request => (
            <Card key={request.id}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <CardTitle className="text-base">{request.requester?.fullName || "Desconhecido"}</CardTitle>
                  <Badge variant={getStatusVariant(request.status)}>{getStatusLabel(request.status)}</Badge>
                </div>
              </CardHeader>
              <CardContent className="text-sm space-y-2">
                <p><span className="font-medium">Data:</span> {format(new Date(request.createdAt), "dd/MM/yyyy HH:mm")}</p>
                <p><span className="font-medium">Aprovador:</span> {request.approver?.fullName || "N/A"}</p>
                <div>
                    <p className="font-medium mb-1">Solicitação:</p>
                    <div className="flex flex-wrap gap-1">
                        {(request.requestedModules || []).map((req, index) => {
                            const module = MODULES[req.moduleKey];
                            const permissions = req.permissionLevels.join(', ');
                            return (
                                <Badge key={index} variant="outline" className="h-auto py-1">
                                    {module?.name || req.moduleKey} ({permissions})
                                </Badge>
                            );
                        })}
                    </div>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="text-center py-10 text-muted-foreground">
            Nenhuma solicitação encontrada.
          </div>
        )}
      </div>
    </TooltipProvider>
  );
}