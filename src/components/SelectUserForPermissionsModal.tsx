import { useAuth } from "@/contexts/AuthContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { User } from "@/types/auth";
import { formatPosition } from "@/lib/utils";

interface SelectUserForPermissionsModalProps {
  open: boolean;
  onClose: () => void;
  onSelectUser: (user: User) => void;
  moduleName: string;
}

export function SelectUserForPermissionsModal({ open, onClose, onSelectUser, moduleName }: SelectUserForPermissionsModalProps) {
  const { allUsers, user: currentUser } = useAuth();

  const usersToList = currentUser?.position === 'CEO' ? allUsers : allUsers.filter(u => u.id !== currentUser?.id);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Gerenciar Permissões para "{moduleName}"</DialogTitle>
          <DialogDescription>
            Selecione um usuário para editar suas permissões neste módulo.
          </DialogDescription>
        </DialogHeader>
        <Command className="rounded-lg border shadow-md mt-4">
          <CommandInput placeholder="Buscar usuário..." />
          <CommandList>
            <CommandEmpty>Nenhum usuário encontrado.</CommandEmpty>
            <CommandGroup>
              {usersToList.map((user) => (
                <CommandItem
                  key={user.id}
                  value={user.fullName}
                  onSelect={() => {
                    onSelectUser(user);
                  }}
                  className="cursor-pointer"
                >
                  {user.fullName} ({formatPosition(user.position)})
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}