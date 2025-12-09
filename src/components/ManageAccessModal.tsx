import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useDocumentation } from "@/contexts/DocumentationContext";
import { DocItem, AccessControl } from "@/types/documentation";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { X, ChevronsUpDown, UserPlus, Check } from "lucide-react";
import { MODULES } from "@/lib/hierarchy";
import { PERMISSIONS, PermissionLevel } from "@/lib/permissions";
import { cn } from "@/lib/utils";

interface ManageAccessModalProps {
  item: DocItem | null;
  open: boolean;
  onClose: () => void;
}

// Mapeamento de níveis de permissão para rótulos em Português
const PERMISSION_LABELS: Record<PermissionLevel, string> = {
    VIEW: "Ler",
    INSERT: "Inserir",
    EDIT: "Editar",
    DELETE: "Excluir",
    UPLOAD: "Upload",
    DOWNLOAD: "Download",
    FULL: "Completo",
};

export function ManageAccessModal({ item, open, onClose }: ManageAccessModalProps) {
  const { allUsers } = useAuth();
  const { updateAccess } = useDocumentation();
  // Usamos um mapa temporário para gerenciar as permissões granulares
  const [aclMap, setAclMap] = useState<Map<string, PermissionLevel[]>>(new Map());
  const [isUserSelectorOpen, setIsUserSelectorOpen] = useState(false);

  // Detalhes do módulo de documentação
  const docModule = MODULES.documentation;
  const docPermissionKey = docModule.permissions[0]?.key;
  const docPermissionDetails = PERMISSIONS.find(p => p.key === docPermissionKey);
  const availableLevels = docPermissionDetails?.levels || [];

  useEffect(() => {
    if (item) {
      const initialMap = new Map<string, PermissionLevel[]>();
      (item.accessControlList || []).forEach(entry => {
        // Garante que a permissão seja tratada como um array de PermissionLevel
        const permissionsArray = Array.isArray(entry.permission) ? entry.permission : [];
        initialMap.set(entry.userId, permissionsArray);
      });
      setAclMap(initialMap);
    }
  }, [item, availableLevels]);

  const owner = useMemo(() => allUsers.find(u => u.id === item?.ownerId), [allUsers, item]);
  
  const usersWithAccess = useMemo(() => {
    const userIds = Array.from(aclMap.keys());
    return userIds.map(userId => {
      const user = allUsers.find(u => u.id === userId);
      return { 
        userId, 
        fullName: user?.fullName || "Usuário desconhecido",
        permissions: aclMap.get(userId) || [],
      };
    });
  }, [aclMap, allUsers, item]);

  const availableUsersToAdd = useMemo(() => {
    const userIdsWithAccess = new Set(aclMap.keys());
    userIdsWithAccess.add(item?.ownerId || '');
    return allUsers.filter(u => !userIdsWithAccess.has(u.id));
  }, [aclMap, allUsers, item]);

  const handleAddUser = (userId: string) => {
    // Adiciona com a permissão padrão (VIEW)
    setAclMap(prev => new Map(prev).set(userId, ['VIEW']));
    setIsUserSelectorOpen(false); // Fecha o popover após a seleção
  };

  const handleRemoveUser = (userId: string) => {
    setAclMap(prev => {
        const newMap = new Map(prev);
        newMap.delete(userId);
        return newMap;
    });
  };

  const handlePermissionToggle = (userId: string, level: PermissionLevel, isChecked: boolean) => {
    setAclMap(prev => {
        const newMap = new Map(prev);
        let currentLevels = newMap.get(userId) || [];

        if (isChecked) {
            if (!currentLevels.includes(level)) {
                currentLevels = [...currentLevels, level].sort();
            }
        } else {
            currentLevels = currentLevels.filter(l => l !== level);
        }

        newMap.set(userId, currentLevels);
        return newMap;
    });
  };

  const handleSaveChanges = () => {
    if (!item) return;
    
    // Converte o Map de volta para o formato AccessControl[]
    const newAcl: AccessControl[] = Array.from(aclMap.entries())
        .filter(([, permissions]) => permissions.length > 0)
        .map(([userId, permissions]) => ({
            userId,
            permission: permissions, // Agora é PermissionLevel[]
        }));

    updateAccess(item.id, newAcl);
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
                  <Badge variant="default">Proprietário</Badge>
                </div>
                {/* Other users */}
                {usersWithAccess.map(user => (
                  <div key={user.userId} className="p-2 rounded-md border bg-muted/50 space-y-2">
                    <div className="flex items-center justify-between">
                        <p className="font-medium">{user.fullName}</p>
                        <Button variant="ghost" size="icon" className="text-destructive" onClick={() => handleRemoveUser(user.userId)}>
                            <X className="w-4 h-4" />
                        </Button>
                    </div>
                    
                    <div className="flex flex-wrap gap-x-4 gap-y-2 pt-2 border-t">
                        {availableLevels.map(level => (
                            <div key={level} className="flex items-center space-x-2">
                                <Checkbox
                                    id={`perm-${user.userId}-${level}`}
                                    checked={user.permissions.includes(level)}
                                    onCheckedChange={(checked) => handlePermissionToggle(user.userId, level, checked as boolean)}
                                />
                                <Label htmlFor={`perm-${user.userId}-${level}`} className="text-sm font-medium cursor-pointer">
                                    {PERMISSION_LABELS[level] || level}
                                </Label>
                            </div>
                        ))}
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
                        <CommandItem 
                          key={user.id} 
                          value={user.fullName}
                          onSelect={(currentValue) => {
                            // O onSelect do CommandItem retorna o valor (fullName neste caso)
                            // Mas precisamos do ID. Usamos o ID do loop.
                            handleAddUser(user.id);
                          }}
                        >
                          <Check className={cn("mr-2 h-4 w-4 opacity-0")} />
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