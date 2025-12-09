import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { User } from "@/types/auth";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EditUserModal } from "./EditUserModal";
import { CreateEmployeeModal } from "./CreateEmployeeModal";
import { Edit, Trash2, Mail, Briefcase, Building, Plus } from "lucide-react";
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
import { formatPosition } from "@/lib/utils";

export function UserManagementPanel() {
  const { allUsers, user: currentUser, deleteUserImmediately, initiateUserDeletion, deletionRequests, requestsToConfirm, stores } = useAuth();

  // Refatoração do estado: usar um estado booleano para controlar a abertura do Dialog
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const usersToList = allUsers.filter(u => u.id !== currentUser?.id && (currentUser?.position === 'CEO' || u.position !== 'CEO'));

  const allPendingDeletionRequests = [...deletionRequests, ...requestsToConfirm];

  const handleDelete = (targetUser: User) => {
    if (!currentUser) return;

    if (currentUser.position === 'CEO') {
      deleteUserImmediately(targetUser.id);
    } else if (currentUser.canDeleteUsers) {
      initiateUserDeletion(targetUser.id);
    }
  };

  const handleOpenEdit = (user: User) => {
    setEditingUser(user);
    setIsEditModalOpen(true);
  };

  const handleCloseEdit = () => {
    setIsEditModalOpen(false);
    // Adiciona um pequeno atraso para limpar o usuário, garantindo que o Dialog Radix tenha tempo para fechar o Portal
    // 300ms é um valor seguro para a maioria das animações de fechamento do Radix.
    setTimeout(() => setEditingUser(null), 300);
  };

  return (
    <>
      {/* O botão de criação foi removido daqui */}

      {/* Desktop View */}
      <div className="rounded-md border overflow-x-auto hidden md:block">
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
                  <TableCell>{user.fullName}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>{formatPosition(user.position)}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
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
                      <Button variant="outline" size="icon" onClick={() => handleOpenEdit(user)}>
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

      {/* Mobile View */}
      <div className="space-y-4 md:hidden">
        {usersToList.map((user) => {
          const pendingRequest = allPendingDeletionRequests.find(r => r.targetUserId === user.id);
          const userStores = user.storeIds?.map(id => stores.find(s => s.id === id)?.name).filter(Boolean) || [];
          return (
            <Card key={user.id}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <CardTitle className="text-base">{user.fullName}</CardTitle>
                  <Badge variant={user.isActive ? "default" : "destructive"}>
                    {user.isActive ? "Ativo" : "Inativo"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Mail className="w-4 h-4" />
                  <span>{user.email}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Briefcase className="w-4 h-4" />
                  <span>{formatPosition(user.position)}</span>
                </div>
                <div className="flex items-start gap-2 text-muted-foreground">
                  <Building className="w-4 h-4 mt-1 shrink-0" />
                  <div className="flex flex-wrap gap-1">
                    {userStores.length > 0 ? userStores.map(storeName => <Badge key={storeName} variant="outline">{storeName}</Badge>) : <span>Nenhuma loja</span>}
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex justify-end gap-2">
                <Button variant="outline" size="icon" onClick={() => handleOpenEdit(user)}>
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
              </CardFooter>
            </Card>
          );
        })}
      </div>

      {/* Renderiza o modal apenas se houver um usuário para editar */}
      {editingUser && (
        <EditUserModal
          user={editingUser}
          open={isEditModalOpen}
          onClose={handleCloseEdit}
        />
      )}

      {/* O modal CreateEmployeeModal foi removido daqui */}
    </>
  );
}