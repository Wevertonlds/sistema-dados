import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/contexts/AuthContext";
import { User, Position } from "@/types/auth";
import { X, Check, ChevronsUpDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

// Definições de Hierarquia Simplificadas (Temporárias)
const POSITIONS: Position[] = [
  "CEO",
  "DIRETOR",
  "GERENTE",
  "SUB_GERENTE",
  "INSPETOR",
  "VENDEDOR",
  "ENTREGADOR",
  "ANALISTA",
];

const HIERARCHY_LEVELS_SIMPLE = {
  CEO: { level: 1, canApproveUpToLevel: 8 },
  DIRETOR: { level: 2, canApproveUpToLevel: 7 },
  GERENTE: { level: 3, canApproveUpToLevel: 6 },
  SUB_GERENTE: { level: 4, canApproveUpToLevel: 5 },
  INSPETOR: { level: 5, canApproveUpToLevel: 4 },
  VENDEDOR: { level: 6, canApproveUpToLevel: 3 },
  ENTREGADOR: { level: 7, canApproveUpToLevel: 2 },
  ANALISTA: { level: 8, canApproveUpToLevel: 2 },
};

function getHierarchyByPositionSimple(position: Position) {
    return HIERARCHY_LEVELS_SIMPLE[position] || { level: 99, canApproveUpToLevel: 0 };
}

interface EditUserModalProps {
  user: User;
  open: boolean;
  onClose: () => void;
}

export function EditUserModal({ user, open, onClose }: EditUserModalProps) {
  const { updateUser, user: currentUser, stores } = useAuth();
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

  const defaultApprovalLevel = getHierarchyByPositionSimple(position).canApproveUpToLevel;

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
                  {Object.values(HIERARCHY_LEVELS_SIMPLE)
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
                <Label>Módulos Aprovados</Label>
                <ScrollArea className="h-[150px] rounded-md border p-2">
                    <div className="flex flex-wrap gap-1">
                        {Object.keys(user.approvedModules).length > 0 ? (
                            Object.keys(user.approvedModules).map(moduleKey => (
                                <Badge key={moduleKey} variant="default">{moduleKey}</Badge>
                            ))
                        ) : (
                            <p className="text-sm text-muted-foreground">Nenhum módulo aprovado.</p>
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