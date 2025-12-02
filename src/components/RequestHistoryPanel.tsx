import { useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { AccessRequest } from "@/types/auth";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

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
    <>
      {/* Desktop View */}
      <div className="rounded-md border overflow-x-auto hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Solicitante</TableHead>
              <TableHead>Data</TableHead>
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
                    <Badge variant={getStatusVariant(request.status)}>{getStatusLabel(request.status)}</Badge>
                  </TableCell>
                  <TableCell>{request.approver?.fullName || "N/A"}</TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={4} className="h-24 text-center">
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
              <CardContent className="text-sm space-y-1">
                <p><span className="font-medium">Data:</span> {format(new Date(request.createdAt), "dd/MM/yyyy HH:mm")}</p>
                <p><span className="font-medium">Aprovador:</span> {request.approver?.fullName || "N/A"}</p>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="text-center py-10 text-muted-foreground">
            Nenhuma solicitação encontrada.
          </div>
        )}
      </div>
    </>
  );
}