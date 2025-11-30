import { useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { AccessRequest, User, ModuleKey } from "@/types/auth";
import { MODULES } from "@/lib/hierarchy";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

export function RequestHistoryPanel() {
  const { allRequests, getAllUsers } = useAuth();
  const allUsers = useMemo(() => getAllUsers(), [getAllUsers]);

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

  return (
    <div className="rounded-md border">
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
                  <Badge variant={getStatusVariant(request.status)}>{request.status}</Badge>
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
  );
}