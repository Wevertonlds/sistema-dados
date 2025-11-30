import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { User } from "@/types/auth";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EditUserModal } from "./EditUserModal";
import { Edit, Trash2 } from "lucide-react";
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

export function UserManagementPanel() {
  const { allUsers, user: currentUser, deleteUserImmediately, initiateUserDeletion, deletionRequests, requestsToConfirm, stores } = useAuth();
  const [editingUser, setEditingUser] = useState<User | null>(null);

  const usersToList = allUsers.filter(u => u.id !== currentUser?.id && u.position !== 'CEO');

  const allPendingDeletionRequests = [...deletionRequests, ...requestsToConfirm];

  const handleDelete = (targetUser: User) => {
    if (!currentUser) return;

    if (currentUser.position === 'CEO') {
      deleteUserImmediately(targetUser.id);
    } else if (currentUser.canDeleteUsers) {
      initiateUserDeletion(targetUser.id);
    }
  };

  return (
    <>
      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Cargo</TableHead>
              <TableHead>Loja(s)</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {usersToList.map((user) => {
              const pendingRequest = allPendingDeletionRequests.find(r => r.targetUserId === user.id);
              const userStores = user.storeIds?.map(id => stores.find(s => s.id === id)?.name).filter(Boolean) || [];
              return (
                <TableRow key={user.id}>
                  <TableCell className="whitespace-nowrap">{user.fullName}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>{user.position}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1 min-w-[120px]">
                      {userStores.map(storeName => <Badge key={storeName} variant="outline">{storeName}</Badge>)}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={user.isActive ? "default" : "destructive"}>
                      {user.isActive ? "Ativo" : "Inativo"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex gap-2 justify-end">
                      <Button variant="outline" size="icon" onClick={() => setEditingUser(user)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      {(currentUser?.position === 'CEO' || currentUser?.canDeleteUsers) && (
                        pendingRequest ? (
                          <Button variant="destructive" size="icon" disabled>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        ) : (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="destructive" size="icon">
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  {currentUser?.position === 'CEO'
                                    ? `Esta ação é irreversível e excluirá permanentemente o usuário ${user.fullName}.`
                                    : `Isso enviará uma solicitação para excluir o usuário ${user.fullName}. A exclusão final requer aprovação.`
                                  }
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDelete(user)}>
                                  {currentUser?.position === 'CEO' ? 'Excluir Agora' : 'Enviar Solicitação'}
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        )
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      {editingUser && (
        <EditUserModal
          user={editingUser}
          open={!!editingUser}
          onClose={() => setEditingUser(null)}
        />
      )}
    </>
  );
}