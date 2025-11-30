import { useAuth } from "@/contexts/AuthContext";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { User } from "@/types/auth";
import { useMemo } from "react";

export function ChatManagementPanel() {
  const { allUsers, user: currentUser, updateUser } = useAuth();

  const usersToList = useMemo(() => {
    // Exclui o usuário atual da lista
    return allUsers.filter(u => u.id !== currentUser?.id);
  }, [allUsers, currentUser]);

  const handleToggleChat = async (targetUser: User, checked: boolean) => {
    await updateUser(targetUser.id, { canUseChat: checked });
  };

  return (
    <div className="rounded-md border overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nome</TableHead>
            <TableHead>Cargo</TableHead>
            <TableHead className="text-right">Permissão de Chat</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {usersToList.length > 0 ? (
            usersToList.map((user) => (
              <TableRow key={user.id}>
                <TableCell className="whitespace-nowrap">{user.fullName}</TableCell>
                <TableCell>{user.position}</TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end space-x-2">
                    <Switch
                      id={`chat-switch-${user.id}`}
                      checked={!!user.canUseChat}
                      onCheckedChange={(checked) => handleToggleChat(user, checked)}
                    />
                    <Label htmlFor={`chat-switch-${user.id}`}>
                      {user.canUseChat ? "Ativo" : "Inativo"}
                    </Label>
                  </div>
                </TableCell>
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={3} className="h-24 text-center">
                Nenhum outro usuário encontrado.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}