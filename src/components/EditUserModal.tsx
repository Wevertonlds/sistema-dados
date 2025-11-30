import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/contexts/AuthContext";
import { User, Position, ModuleKey } from "@/types/auth";
import { X, Check, ChevronsUpDown, Trash2 } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { HIERARCHY_LEVELS, POSITIONS, getHierarchyByPosition, MODULES } from "@/lib/hierarchy";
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

interface EditUserModalProps {
  user: User;
  open: boolean;
  onClose: () => void;
}

export function EditUserModal({ user, open, onClose }: EditUserModalProps) {
  const { updateUser, user: currentUser, stores, revokeModuleAccess } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [position, setPosition] = useState<Position>(user.position);
  const [isActive, setIsActive] = useState(user.isActive);
  const [approvalLevel, setApprovalLevel] = useState<number | undefined>(user.canApproveUpToLevel);
  const [canDeleteUsers, setCanDeleteUsers] = useState(!!user.canDeleteUsers);
  const [canViewSystemLogs, setCanViewSystemLogs] = useState(!!user.canViewSystemLogs);
  const [storeIds, setStoreIds] = useState<string[]>(user.storeIds || []);
  const [openStoreSelector, setOpenStoreSelector] = useState(false);

  useEffect(() => {
    setPosition(user.position);
    setIsActive(user.isActive);
    setApprovalLevel(user.canApproveUpToLevel);
    setCanDeleteUsers(!!user.canDeleteUsers);
    setCanViewSystemLogs(!!user.canViewSystemLogs);
    setStoreIds(user.storeIds || []);
  }, [user]);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      await updateUser(user.id, {
        position,
        isActive,
        canApproveUpToLevel: approvalLevel,
        canDeleteUsers,
        canViewSystemLogs,
        storeIds,
      });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRevoke = async (moduleKey: ModuleKey) => {
    await revokeModuleAccess(user.id, moduleKey);
  };

  const defaultHierarchy = getHierarchyByPosition(position);
  const defaultApprovalLevel = defaultHierarchy.canApproveUpToLevel;

  const approvedModulesList = Object.entries(user.approvedModules).filter(([, permissions]) => permissions.length > 0);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Editar Usuário: {user.fullName}</DialogTitle>
          <DialogDescription>
            Altere o cargo, status e permissões do usuário.
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-4">
          {/* Left Column: Settings */}
          <div className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="position">Cargo (Delegação)</Label>
              <Select value={position} onValueChange={(v) => setPosition(v as Position)}>
                <SelectTrigger id="position">
                  <SelectValue placeholder="Selecione o cargo" />
                </SelectTrigger>
                <SelectContent>
                  {POSITIONS.map((pos) => (
                    <SelectItem key={pos} value={pos}>{pos}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Loja(s)</Label>
              <Popover open={openStoreSelector} onOpenChange={setOpenStoreSelector}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={openStoreSelector}
                    className="w-full justify-between h-auto"
                  >
                    <div className="flex gap-1 flex-wrap">
                      {storeIds.length > 0
                        ? storeIds.map(storeId => (
                            <Badge variant="secondary" key={storeId}>
                              {stores.find(s => s.id === storeId)?.name}
                            </Badge>
                          ))
                        : "Selecione a(s) loja(s)"}
                    </div>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                  <Command>
                    <CommandInput placeholder="Buscar loja..." />
                    <CommandList>
                      <CommandEmpty>Nenhuma loja encontrada.</CommandEmpty>
                      <CommandGroup>
                        {stores.map((store) => (
                          <CommandItem
                            key={store.id}
                            onSelect={() => {
                              setStoreIds(prev => 
                                prev.includes(store.id)
                                  ? prev.filter(id => id !== store.id)
                                  : [...prev, store.id]
                              );
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                storeIds.includes(store.id) ? "opacity-100" : "opacity-0"
                              )}
                            />
                            {store.name}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="status">Status (Revogação Total)</Label>
              <div className="flex items-center space-x-2 pt-2">
                <Switch id="status" checked={isActive} onCheckedChange={setIsActive} />
                <Label htmlFor="status">{isActive ? "Ativo" : "Inativo"}</Label>
              </div>
            </div>
          </div>

          {/* Right Column: Permissions */}
          <div className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="approval-level">Nível Máximo de Aprovação (Delegação)</Label>
              <Select
                value={approvalLevel !== undefined ? String(approvalLevel) : "default"}
                onValueChange={(v) => {
                  setApprovalLevel(v === "default" ? undefined : Number(v));
                }}
              >
                <SelectTrigger id="approval-level">
                  <SelectValue placeholder="Definir nível de aprovação" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="default">
                    Padrão do Cargo (Até Nível {defaultApprovalLevel})
                  </SelectItem>
                  {HIERARCHY_LEVELS
                    .sort((a, b) => a.level - b.level)
                    .map(levelInfo => (
                      <SelectItem key={levelInfo.level} value={String(levelInfo.level)}>
                        Até Nível {levelInfo.level} ({levelInfo.position})
                      </SelectItem>
                    ))}
                  <SelectItem value="0">Nenhum (Não pode aprovar)</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Define o nível hierárquico mais alto que este usuário pode aprovar solicitações.
              </p>
            </div>

            {currentUser?.position === 'CEO' && (
              <div className="space-y-4 border-t pt-6">
                <Label>Permissões Especiais</Label>
                <div className="flex items-center space-x-2 pt-2">
                    <Switch id="can-delete" checked={canDeleteUsers} onCheckedChange={setCanDeleteUsers} />
                    <Label htmlFor="can-delete">Pode iniciar exclusão de usuários</Label>
                </div>
                <div className="flex items-center space-x-2 pt-2">
                    <Switch id="can-view-logs" checked={canViewSystemLogs} onCheckedChange={setCanViewSystemLogs} />
                    <Label htmlFor="can-view-logs">Pode ver notificações do sistema</Label>
                </div>
              </div>
            )}
            
            <div className="space-y-2 border-t pt-6">
                <Label>Módulos Aprovados (Revogação por Módulo)</Label>
                <ScrollArea className="h-[150px] rounded-md border p-2">
                    <div className="flex flex-col gap-2">
                        {approvedModulesList.length > 0 ? (
                            approvedModulesList.map(([moduleKey, permissions]) => {
                                const moduleName = MODULES[moduleKey as ModuleKey]?.name || moduleKey;
                                return (
                                    <div key={moduleKey} className="flex items-center justify-between p-2 bg-muted rounded-md">
                                        <div className="flex flex-col">
                                            <span className="font-medium text-sm">{moduleName}</span>
                                            <div className="flex flex-wrap gap-1 mt-1">
                                                {permissions.map(p => <Badge key={p} variant="secondary" className="h-5">{p}</Badge>)}
                                            </div>
                                        </div>
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="destructive" size="icon" className="h-8 w-8 shrink-0">
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>Revogar Acesso?</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        Você tem certeza que deseja revogar todas as permissões do módulo "{moduleName}" para este usuário?
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => handleRevoke(moduleKey as ModuleKey)}>
                                                        Sim, Revogar
                                                    </AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </div>
                                );
                            })
                        ) : (
                            <p className="text-sm text-muted-foreground text-center py-4">Nenhum módulo aprovado.</p>
                        )}
                    </div>
                </ScrollArea>
                <p className="text-xs text-muted-foreground">
                    Módulos aprovados são gerenciados através do Painel de Aprovações.
                </p>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>Cancelar</Button>
          <Button onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? "Salvando..." : "Salvar Alterações"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}