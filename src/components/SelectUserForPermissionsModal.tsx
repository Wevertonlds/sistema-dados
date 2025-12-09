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

  // 1. Regra de acesso no modal (CEO OU autorizado)
  const isCEO = currentUser?.position === "CEO";
  const canManage = isCEO || currentUser?.canManageModules === true;

  // Se não tiver permissão → não exibe modal e nem permite abrir
  if (!canManage) {
    if (open) onClose();
    return null;
  }

  const usersToList = allUsers.filter(u => u.id !== currentUser?.id);

  const handleSelect = (user: User) => {
    onSelectUser(user);
    onClose(); // Fecha o modal após a seleção
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Gerenciar Permissões para "{moduleName}"</DialogTitle>
          <DialogDescription className="pb-2">
            Selecione um usuário para editar permissões deste módulo.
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
                  value={`${user.fullName}-${user.id}`} // Identificador único
                  keywords={[user.fullName, user.email || ""]} // Palavras-chave para busca
                  onSelect={() => handleSelect(user)}
                  className="cursor-pointer data-[selected=true]:bg-primary data-[selected=true]:text-foreground"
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