import { useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { DeletionRequest } from "@/types/auth";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function DeletionRequestHistoryPanel() {
  const { allDeletionRequests, allUsers, user: currentUser } = useAuth();

  const requestsWithDetails = useMemo(() => {
    if (!currentUser) return [];

    let filteredRequests = allDeletionRequests;

    // If the user is not CEO, filter to show only their own requests.
    if (currentUser.position !== 'CEO') {
      filteredRequests = allDeletionRequests.filter(req => req.requesterId === currentUser.id);
    }

    return filteredRequests.map(request => {
      const requester = allUsers.find(u => u.id === request.requesterId);
      const targetUser = allUsers.find(u => u.id === request.targetUserId);
      return { ...request, requester, targetUser };
    }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [allDeletionRequests, allUsers, currentUser]);

  const getStatusVariant = (status: DeletionRequest["status"]) => {
    switch (status) {
      case "completed":
        return "default";
      case "rejected":
        return "destructive";
      case "pending_ceo_approval":
      case "pending_final_confirmation":
        return "secondary";
      default:
        return "outline";
    }
  };

  const getStatusLabel = (status: DeletionRequest["status"]) => {
    switch (status) {
      case "completed":
        return "Concluída";
      case "rejected":
        return "Rejeitada";
      case "pending_ceo_approval":
        return "Pendente (CEO)";
      case "pending_final_confirmation":
        return "Pendente (Final)";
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
              <TableHead>Usuário Excluído</TableHead>
              <TableHead>Solicitante</TableHead>
              <TableHead>Data</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {requestsWithDetails.length > 0 ? (
              requestsWithDetails.map(request => (
                <TableRow key={request.id}>
                  <TableCell>{request.targetUser?.fullName || "Usuário não encontrado"}</TableCell>
                  <TableCell>{request.requester?.fullName || "Usuário não encontrado"}</TableCell>
                  <TableCell>{format(new Date(request.createdAt), "dd/MM/yyyy HH:mm")}</TableCell>
                  <TableCell>
                    <Badge variant={getStatusVariant(request.status)}>{getStatusLabel(request.status)}</Badge>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={4} className="h-24 text-center">
                  Nenhuma solicitação de exclusão encontrada.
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
                  <CardTitle className="text-base">{request.targetUser?.fullName || "Desconhecido"}</CardTitle>
                  <Badge variant={getStatusVariant(request.status)}>{getStatusLabel(request.status)}</Badge>
                </div>
              </CardHeader>
              <CardContent className="text-sm space-y-1">
                <p><span className="font-medium">Solicitante:</span> {request.requester?.fullName}</p>
                <p><span className="font-medium">Data:</span> {format(new Date(request.createdAt), "dd/MM/yyyy HH:mm")}</p>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="text-center py-10 text-muted-foreground">
            Nenhuma solicitação de exclusão encontrada.
          </div>
        )}
      </div>
    </>
  );
}