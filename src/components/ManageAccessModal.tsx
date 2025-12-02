import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useDocumentation } from "@/contexts/DocumentationContext";
import { DocItem, AccessControl, DocPermissionLevel } from "@/types/documentation";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { X, ChevronsUpDown, UserPlus } from "lucide-react";

interface ManageAccessModalProps {
  item: DocItem | null;
  open: boolean;
  onClose: () => void;
}

export function ManageAccessModal({ item, open, onClose }: ManageAccessModalProps) {
  const { allUsers } = useAuth();
  const { updateAccess } = useDocumentation();
  const [acl, setAcl] = useState<AccessControl[]>([]);
  const [isUserSelectorOpen, setIsUserSelectorOpen] = useState(false);

  useEffect(() => {
    if (item) {
      setAcl(item.accessControlList || []);
    }
  }, [item]);

  const owner = useMemo(() => allUsers.find(u => u.id === item?.ownerId), [allUsers, item]);
  const usersWithAccess = useMemo(() => {
    return acl.map(entry => {
      const user = allUsers.find(u => u.id === entry.userId);
      return { ...entry, fullName: user?.fullName || "Usuário desconhecido" };
    });
  }, [acl, allUsers]);

  const availableUsersToAdd = useMemo(() => {
    const userIdsWithAccess = new Set(acl.map(e => e.userId));
    userIdsWithAccess.add(item?.ownerId || '');
    return allUsers.filter(u => !userIdsWithAccess.has(u.id));
  }, [acl, allUsers, item]);

  const handleAddUser = (userId: string) => {
    setAcl(prev => [...prev, { userId, permission: "view" }]);
    setIsUserSelectorOpen(false);
  };

  const handleRemoveUser = (userId: string) => {
    setAcl(prev => prev.filter(e => e.userId !== userId));
  };

  const handlePermissionChange = (userId: string, permission: DocPermissionLevel) => {
    setAcl(prev => prev.map(e => e.userId === userId ? { ...e, permission } : e));
  };

  const handleSaveChanges = () => {
    if (item) {
      updateAccess(item.id, acl);
    }
    onClose();
  };

  if (!item) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Gerenciar Acesso a "{item.name}"</DialogTitle>
          <DialogDescription>
            Controle quem pode visualizar ou editar este item.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4 space-y-6">
          <div>
            <h4 className="font-medium mb-2">Pessoas com acesso</h4>
            <ScrollArea className="h-48 rounded-md border">
              <div className="p-2 space-y-2">
                {/* Owner */}
                <div className="flex items-center justify-between p-2">
                  <div>
                    <p className="font-semibold">{owner?.fullName}</p>
                    <p className="text-sm text-muted-foreground">{owner?.email}</p>
                  </div>
                  {/* Usando variant="default" para garantir fundo primário e texto branco */}
                  <Badge variant="default">Proprietário</Badge>
                </div>
                {/* Other users */}
                {usersWithAccess.map(user => (
                  <div key={user.userId} className="flex items-center justify-between p-2 hover:bg-muted/50 rounded-md">
                    <p className="font-medium">{user.fullName}</p>
                    <div className="flex items-center gap-2">
                      <Select value={user.permission} onValueChange={(p) => handlePermissionChange(user.userId, p as DocPermissionLevel)}>
                        <SelectTrigger className="w-28">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="view">Pode ver</SelectItem>
                          <SelectItem value="edit">Pode editar</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button variant="ghost" size="icon" className="text-destructive" onClick={() => handleRemoveUser(user.userId)}>
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
                {usersWithAccess.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center p-4">Apenas o proprietário tem acesso.</p>
                )}
              </div>
            </ScrollArea>
          </div>
          <div>
            <h4 className="font-medium mb-2">Adicionar pessoas</h4>
            <Popover open={isUserSelectorOpen} onOpenChange={setIsUserSelectorOpen}>
              <PopoverTrigger asChild>
                <Button variant="outline" role="combobox" className="w-full justify-between">
                  <span className="flex items-center gap-2"><UserPlus className="w-4 h-4" /> Adicionar usuário</span>
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                <Command>
                  <CommandInput placeholder="Buscar usuário..." />
                  <CommandList>
                    <CommandEmpty>Nenhum usuário encontrado.</CommandEmpty>
                    <CommandGroup>
                      {availableUsersToAdd.map(user => (
                        <CommandItem key={user.id} onSelect={() => handleAddUser(user.id)}>
                          {user.fullName}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={handleSaveChanges}>Salvar Alterações</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}