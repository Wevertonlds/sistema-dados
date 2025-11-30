import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/contexts/AuthContext";
import { User, Position, ModuleKey, PermissionLevel, ApprovedModules } from "@/types/auth";
import { POSITIONS, MODULES, HIERARCHY_LEVELS, getHierarchyByPosition } from "@/lib/hierarchy";
import { STORES } from "@/lib/stores";
import { X, Check, ChevronsUpDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface EditUserModalProps {
  user: User;
  open: boolean;
  onClose: () => void;
}

const PERMISSIONS: { key: PermissionLevel; label: string }[] = [
  { key: "read", label: "Ler" },
  { key: "insert", label: "Inserir" },
  { key: "edit", label: "Editar" },
  { key: "delete", label: "Excluir" },
];

export function EditUserModal({ user, open, onClose }: EditUserModalProps) {
  const { updateUser, user: currentUser } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [position, setPosition] = useState<Position>(user.position);
  const [isActive, setIsActive] = useState(user.isActive);
  const [approvedModules, setApprovedModules] = useState<ApprovedModules>(user.approvedModules || {});
  const [approvalLevel, setApprovalLevel] = useState<number | undefined>(user.canApproveUpToLevel);
  const [canDeleteUsers, setCanDeleteUsers] = useState(!!user.canDeleteUsers);
  const [canViewSystemLogs, setCanViewSystemLogs] = useState(!!user.canViewSystemLogs);
  const [storeIds, setStoreIds] = useState<string[]>(user.storeIds || []);
  const [openStoreSelector, setOpenStoreSelector] = useState(false);

  useEffect(() => {
    setPosition(user.position);
    setIsActive(user.isActive);
    setApprovedModules(user.approvedModules || {});
    setApprovalLevel(user.canApproveUpToLevel);
    setCanDeleteUsers(!!user.canDeleteUsers);
    setCanViewSystemLogs(!!user.canViewSystemLogs);
    setStoreIds(user.storeIds || []);
  }, [user]);

  const handlePermissionToggle = (moduleKey: ModuleKey, permission: PermissionLevel) => {
    setApprovedModules(prev => {
      const newModules = { ...prev };
      const permissions = new Set(newModules[moduleKey] || []);
      if (permissions.has(permission)) {
        permissions.delete(permission);
      } else {
        permissions.add(permission);
      }
      newModules[moduleKey] = Array.from(permissions);
      return newModules;
    });
  };

  const handleRevokeModule = (moduleKey: ModuleKey) => {
    setApprovedModules(prev => {
      const newModules = { ...prev };
      newModules[moduleKey] = [];
      return newModules;
    });
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      await updateUser(user.id, {
        position,
        isActive,
        approvedModules,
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

  const defaultApprovalLevel = getHierarchyByPosition(position).canApproveUpToLevel;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl">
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
                              {STORES.find(s => s.id === storeId)?.name}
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
                        {STORES.map((store) => (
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
                  {Object.values(HIERARCHY_LEVELS)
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
          </div>

          {/* Right Column: Modules */}
          <div>
            <Label className="text-base font-semibold mb-2 block">
              Controle de Acesso por Módulo
            </Label>
            <p className="text-sm text-muted-foreground mb-3">
              Aqui você pode conceder ou revogar permissões para cada módulo individualmente.
            </p>
            <ScrollArea className="h-[450px] rounded-md border p-4">
              <div className="space-y-4">
                {Object.values(MODULES).map((module) => (
                  <div key={module.key} className="p-4 rounded-lg border bg-card">
                    <div className="flex justify-between items-center mb-3">
                      <Label className="font-medium text-base">{module.name}</Label>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => handleRevokeModule(module.key)}
                      >
                        <X className="w-4 h-4 mr-2" />
                        Revogar Módulo
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-4">
                      {PERMISSIONS.map((p) => (
                        <div key={p.key} className="flex items-center space-x-2">
                          <Checkbox
                            id={`edit-${user.id}-${module.key}-${p.key}`}
                            checked={approvedModules[module.key]?.includes(p.key)}
                            onCheckedChange={() => handlePermissionToggle(module.key, p.key)}
                          />
                          <Label htmlFor={`edit-${user.id}-${module.key}-${p.key}`} className="text-sm font-normal cursor-pointer">
                            {p.label}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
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