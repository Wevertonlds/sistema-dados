import { useAuth } from "@/contexts/AuthContext";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { User } from "@/types/auth";
import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatPosition } from "@/lib/utils";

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
    <>
      {/* Desktop View */}
      <div className="rounded-md border overflow-x-auto hidden md:block">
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
                  <TableCell>{user.fullName}</TableCell>
                  <TableCell>{formatPosition(user.position)}</TableCell>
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

      {/* Mobile View */}
      <div className="space-y-4 md:hidden">
        {usersToList.length > 0 ? (
          usersToList.map((user) => (
            <Card key={user.id}>
              <CardHeader>
                <CardTitle className="text-base">{user.fullName}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">{formatPosition(user.position)}</span>
                  <div className="flex items-center space-x-2">
                    <Switch
                      id={`chat-switch-mob-${user.id}`}
                      checked={!!user.canUseChat}
                      onCheckedChange={(checked) => handleToggleChat(user, checked)}
                    />
                    <Label htmlFor={`chat-switch-mob-${user.id}`}>
                      {user.canUseChat ? "Ativo" : "Inativo"}
                    </Label>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <div className="text-center py-10 text-muted-foreground">
            Nenhum outro usuário encontrado.
          </div>
        )}
      </div>
    </>
  );
}