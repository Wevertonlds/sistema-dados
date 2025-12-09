import { useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";
import { format } from "date-fns";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export function ConfirmDeletionPanel() {
  const { requestsToConfirm, allUsers, confirmFinalDeletion } = useAuth();

  const requestsWithDetails = useMemo(() => {
    return requestsToConfirm.map(request => {
      const targetUser = allUsers.find(u => u.id === request.targetUserId);
      return { ...request, targetUser };
    }).filter(r => r.targetUser);
  }, [requestsToConfirm, allUsers]);

  return (
    <>
      {/* Desktop View */}
      <div className="rounded-md border overflow-x-auto hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Usuário a ser Excluído</TableHead>
              <TableHead>Data da Solicitação</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {requestsWithDetails.length > 0 ? (
              requestsWithDetails.map(request => (
                <TableRow key={request.id}>
                  <TableCell>{request.targetUser?.fullName}</TableCell>
                  <TableCell>{format(new Date(request.createdAt), "dd/MM/yyyy HH:mm")}</TableCell>
                  <TableCell className="text-right">
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="sm" className="gap-2">
                          <Check className="w-4 h-4" />
                          Confirmar Exclusão
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Confirmar Exclusão Final?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Esta ação é irreversível e excluirá permanentemente o usuário {request.targetUser?.fullName}. O CEO já aprovou esta ação.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction onClick={() => confirmFinalDeletion(request.id)}>
                            Sim, Excluir Permanentemente
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={3} className="h-24 text-center">
                  Nenhuma exclusão aguardando sua confirmação final.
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
                <CardTitle className="text-base">Confirmar Exclusão de {request.targetUser?.fullName}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm">
                <p><span className="font-medium">Data da Solicitação:</span> {format(new Date(request.createdAt), "dd/MM/yyyy HH:mm")}</p>
              </CardContent>
              <CardFooter className="flex justify-end">
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button size="sm" className="gap-2 w-full">
                      <Check className="w-4 h-4" />
                      Confirmar Exclusão
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Confirmar Exclusão Final?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Esta ação é irreversível e excluirá permanentemente o usuário {request.targetUser?.fullName}. O CEO já aprovou esta ação.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction onClick={() => confirmFinalDeletion(request.id)}>
                        Sim, Excluir Permanentemente
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </CardFooter>
            </Card>
          ))
        ) : (
          <div className="text-center py-10 text-muted-foreground">
            Nenhuma exclusão aguardando sua confirmação final.
          </div>
        )}
      </div>
    </>
  );
}