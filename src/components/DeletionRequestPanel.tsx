import { useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Check, X } from "lucide-react";
import { format } from "date-fns";

export function DeletionRequestPanel() {
  const { deletionRequests, allUsers, approveUserDeletion, rejectUserDeletion } = useAuth();

  const requestsWithDetails = useMemo(() => {
    return deletionRequests.map(request => {
      const requester = allUsers.find(u => u.id === request.requesterId);
      const targetUser = allUsers.find(u => u.id === request.targetUserId);
      return { ...request, requester, targetUser };
    }).filter(r => r.requester && r.targetUser);
  }, [deletionRequests, allUsers]);

  return (
    <div className="rounded-md border overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Usuário a ser Excluído</TableHead>
            <TableHead>Solicitante</TableHead>
            <TableHead>Data da Solicitação</TableHead>
            <TableHead className="text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {requestsWithDetails.length > 0 ? (
            requestsWithDetails.map(request => (
              <TableRow key={request.id}>
                <TableCell>{request.targetUser?.fullName}</TableCell>
                <TableCell>{request.requester?.fullName}</TableCell>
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
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={4} className="h-24 text-center">
                Nenhuma solicitação de exclusão pendente.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}