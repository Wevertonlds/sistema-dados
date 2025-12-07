import { useState, useEffect, useMemo } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/contexts/AuthContext";
import { User, Position, ModuleKey, ApprovedModules, PermissionLevel } from "@/types/auth";
import { X, Check, ChevronsUpDown, Trash2, Copy } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { cn, formatPosition } from "@/lib/utils";
import { HIERARCHY_LEVELS, POSITIONS, getHierarchyByPosition, MODULES } from "@/lib/hierarchy";
import { PERMISSIONS } from "@/lib/permissions";
import { ModuleAdder } from "./ModuleAdder";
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
import { toast as sonnerToast } from "sonner";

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

interface EditUserModalProps {
  user: User;
  open: boolean;
  onClose: () => void;
}

// Componente auxiliar para clonar permissões
function PermissionCloner({ onClone }: { onClone: (sourceUser: User) => void }) {
    const { allUsers, user: currentUser } = useAuth();
    const [open, setOpen] = useState(false);
    const [value, setValue] = useState("");

    const usersToCloneFrom = useMemo(() => {
        return allUsers.filter(u => u.id !== currentUser?.id);
    }, [allUsers, currentUser]);

    const handleSelect = (userId: string) => {
        const sourceUser = usersToCloneFrom.find(u => u.id === userId);
        if (sourceUser) {
            onClone(sourceUser);
            setValue("");
            setOpen(false);
        }
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    // Mantendo text-foreground para contraste
                    className="w-full justify-between gap-2 text-foreground border-primary/50 hover:bg-primary/5"
                >
                    <Copy className="w-4 h-4 text-primary" />
                    Clonar Permissões de...
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                <Command>
                    <CommandInput placeholder="Buscar usuário..." />
                    <CommandList>
                        <CommandGroup>
                            {usersToCloneFrom.map((u) => (
                                <CommandItem
                                    key={u.id}
                                    value={u.fullName}
                                    onSelect={() => handleSelect(u.id)}
                                    // AQUI: Sobrescrevendo o estilo de seleção
                                    className="data-[selected=true]:bg-primary data-[selected=true]:text-foreground"
                                >
                                    <Check
                                        className={cn(
                                            "mr-2 h-4 w-4",
                                            value === u.id ? "opacity-100" : "opacity-0"
                                        )}
                                    />
                                    {u.fullName} ({formatPosition(u.position)})
                                </CommandItem>
                            ))}
                        </CommandGroup>
                        <CommandEmpty>Nenhum usuário encontrado.</CommandEmpty>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}


export function EditUserModal({ user, open, onClose }: EditUserModalProps) {
  const { updateUser, user: currentUser, stores, revokeModuleAccess, updateModulePermissions } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [position, setPosition] = useState<Position>(user.position);
  const [isActive, setIsActive] = useState(user.isActive);
  const [approvalLevel, setApprovalLevel] = useState<number | undefined>(user.canApproveUpToLevel);
  const [canDeleteUsers, setCanDeleteUsers] = useState(!!user.canDeleteUsers);
  const [canUseChat, setCanUseChat] = useState(!!user.canUseChat);
  const [canManageModules, setCanManageModules] = useState(!!user.canManageModules);
  const [canManageUsers, setCanManageUsers] = useState(!!user.canManageUsers);
  const [storeIds, setStoreIds] = useState<string[]>(user.storeIds || []);
  const [openStoreSelector, setOpenStoreSelector] = useState(false);
  
  // Estado para gerenciar as permissões editáveis
  const [editablePermissions, setEditablePermissions] = useState<ApprovedModules>({});

  useEffect(() => {
    setPosition(user.position);
    setIsActive(user.isActive);
    setApprovalLevel(user.canApproveUpToLevel);
    setCanDeleteUsers(!!user.canDeleteUsers);
    setCanUseChat(!!user.canUseChat);
    setCanManageModules(!!user.canManageModules);
    setCanManageUsers(!!user.canManageUsers);
    setStoreIds(user.storeIds || []);
    // Inicializa o estado de permissões editáveis com as permissões atuais do usuário
    setEditablePermissions(user.approvedModules);
  }, [user]);

  const defaultHierarchy = getHierarchyByPosition(position);
  const defaultApprovalLevel = defaultHierarchy.canApproveUpToLevel;
  
  // Filtra os níveis de aprovação disponíveis com base no nível do usuário logado
  const availableApprovalLevels = useMemo(() => {
      if (!currentUser) return [];
      
      // O nível de aprovação que o usuário logado pode delegar é o seu próprio nível máximo de aprovação.
      // Se o usuário logado é CEO (Nível 1), ele pode delegar até o Nível 10 (o mais baixo).
      // Se o usuário logado é Diretor (Nível 2), ele pode delegar até o Nível 9.
      const maxDelegableLevel = currentUser.canApproveUpToLevel ?? getHierarchyByPosition(currentUser.position).canApproveUpToLevel;
      
      // Filtra os níveis hierárquicos que são iguais ou inferiores (maior número) ao nível máximo que o currentUser pode aprovar.
      return HIERARCHY_LEVELS
          .filter(levelInfo => levelInfo.level >= maxDelegableLevel)
          .sort((a, b) => a.level - b.level);
  }, [currentUser]);


  const approvedModulesList = useMemo(() => {
    // Retorna todas as chaves de módulos que estão no estado editablePermissions,
    // mapeadas para suas permissões (que podem ser um array vazio).
    return Object.entries(editablePermissions).map(([key, permissions]) => ({
        moduleKey: key as ModuleKey,
        permissions: permissions || [],
    }));
  }, [editablePermissions]);
  
  const approvedModuleKeys = useMemo(() => approvedModulesList.map(item => item.moduleKey), [approvedModulesList]);

  const handlePermissionToggle = (moduleKey: ModuleKey, level: PermissionLevel, isChecked: boolean) => {
    setEditablePermissions((prev) => {
      const newPermissions = { ...prev };
      let currentLevels = (newPermissions[moduleKey] || []) as PermissionLevel[];

      if (isChecked) {
        if (!currentLevels.includes(level)) {
          currentLevels = [...currentLevels, level].sort();
        }
      } else {
        currentLevels = currentLevels.filter(l => l !== level);
      }

      if (currentLevels.length > 0) {
        newPermissions[moduleKey] = currentLevels;
      } else {
        // Se todas as permissões forem desmarcadas, mantemos a chave no objeto, mas com array vazio.
        // Isso garante que o módulo continue visível para reativação.
        newPermissions[moduleKey] = [];
      }
      return newPermissions;
    });
  };

  const handleRevokeModule = async (moduleKey: ModuleKey) => {
    // Revoga no backend (AuthContext)
    await revokeModuleAccess(user.id, moduleKey);
    // Atualiza o estado local para refletir a mudança imediatamente
    setEditablePermissions(prev => {
        const newPermissions = { ...prev };
        delete newPermissions[moduleKey];
        return newPermissions;
    });
  };

  const handleAddModule = (moduleKey: ModuleKey) => {
    const moduleDetails = MODULES[moduleKey];
    if (!moduleDetails) return;

    // Adiciona o módulo com um array de permissões vazio.
    // O usuário pode então selecionar as permissões desejadas.
    setEditablePermissions(prev => ({
        ...prev,
        [moduleKey]: [], 
    }));
  };
  
  const handleClonePermissions = (sourceUser: User) => {
      // Copia permissões de módulo
      setEditablePermissions(sourceUser.approvedModules);
      
      // Copia permissões especiais
      setCanDeleteUsers(!!sourceUser.canDeleteUsers);
      setCanUseChat(!!sourceUser.canUseChat);
      setCanManageModules(!!sourceUser.canManageModules);
      setCanManageUsers(!!sourceUser.canManageUsers);
      setApprovalLevel(sourceUser.canApproveUpToLevel);
      
      // Copia lojas
      setStoreIds(sourceUser.storeIds || []);
      
      // Copia cargo (opcional, mas útil para substituição)
      setPosition(sourceUser.position);
      
      sonnerToast.success(`Permissões de ${sourceUser.fullName} copiadas com sucesso!`, {
          description: "Lembre-se de salvar as alterações para aplicá-las.",
      });
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      // 1. Atualiza as configurações gerais do usuário
      await updateUser(user.id, {
        position,
        isActive,
        canApproveUpToLevel: approvalLevel,
        canDeleteUsers,
        canUseChat,
        canManageModules,
        canManageUsers,
        storeIds,
      });

      // 2. Atualiza as permissões de cada módulo editado
      const permissionUpdates = approvedModulesList.map(item => {
        return updateModulePermissions(user.id, item.moduleKey, item.permissions);
      });

      // 3. Revoga módulos que foram removidos (se houver)
      // Esta lógica foi simplificada, pois o updateModulePermissions já lida com a revogação se o array for vazio.
      // No entanto, se a chave foi DELETADA do editablePermissions (via Revogar Módulo), precisamos garantir a revogação.
      const modulesToRevoke = Object.keys(user.approvedModules).filter(key => !editablePermissions.hasOwnProperty(key as ModuleKey));
      const revocationUpdates = modulesToRevoke.map(moduleKey => {
        return revokeModuleAccess(user.id, moduleKey as ModuleKey);
      });

      await Promise.all([...permissionUpdates, ...revocationUpdates]);

      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const canEditSpecialPermissions = currentUser?.position === 'CEO' || currentUser?.canManageUsers;
  const canManageModulesPermission = currentUser?.canManageModules; // Usando a permissão explícita

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg lg:max-w-4xl xl:max-w-7xl h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Editar Usuário: {user.fullName}</DialogTitle>
          <DialogDescription>
            Altere o cargo, status, lojas e permissões do usuário.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="flex-1 pr-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 py-4">
            {/* Coluna 1: Configurações Básicas */}
            <div className="space-y-6 col-span-1">
              <h3 className="text-lg font-semibold">Informações Básicas</h3>
              <div className="space-y-2">
                <Label htmlFor="position">Cargo (Delegação)</Label>
                <Select value={position} onValueChange={(v) => setPosition(v as Position)}>
                  <SelectTrigger 
                    id="position"
                    // Ajustando o foco para não ter fundo colorido, apenas borda primária
                    className="focus:ring-1 focus:ring-primary focus:ring-offset-0 bg-background"
                  >
                    <SelectValue placeholder="Selecione o cargo" />
                  </SelectTrigger>
                  <SelectContent>
                    {POSITIONS.map((pos) => (
                      <SelectItem key={pos} value={pos}>{formatPosition(pos)}</SelectItem>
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
                      // Removendo o fundo vermelho ao abrir/focar e garantindo fundo padrão
                      className={cn(
                        "w-full justify-between h-auto bg-background",
                        "focus:ring-1 focus:ring-primary focus:ring-offset-0",
                        openStoreSelector && "bg-background"
                      )}
                    >
                      <div className="flex gap-1 flex-wrap">
                        {storeIds.length > 0
                          ? storeIds.map(storeId => (
                              <Badge 
                                variant="secondary" 
                                key={storeId}
                                // Garantindo que o texto da badge seja legível
                                className="text-foreground" 
                              >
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
                              // AQUI: Sobrescrevendo o estilo de seleção
                              className="data-[selected=true]:bg-primary data-[selected=true]:text-foreground"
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

            {/* Coluna 2: Nível de Aprovação e Permissões Especiais */}
            <div className="space-y-6 col-span-1">
              <h3 className="text-lg font-semibold">Delegação e Permissões Especiais</h3>
              <div className="space-y-2">
                <Label htmlFor="approval-level">Nível Máximo de Aprovação</Label>
                <Select
                  value={approvalLevel !== undefined ? String(approvalLevel) : "default"}
                  onValueChange={(v) => {
                    setApprovalLevel(v === "default" ? undefined : Number(v));
                  }}
                >
                  <SelectTrigger 
                    id="approval-level"
                    // Ajustando o foco para não ter fundo colorido, apenas borda primária
                    className="focus:ring-1 focus:ring-primary focus:ring-offset-0 bg-background"
                  >
                    <SelectValue placeholder="Definir nível de aprovação" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">
                      Padrão do Cargo (Até Nível {defaultApprovalLevel})
                    </SelectItem>
                    {availableApprovalLevels
                      .map(levelInfo => (
                        <SelectItem key={levelInfo.level} value={String(levelInfo.level)}>
                          Até Nível {levelInfo.level} ({formatPosition(levelInfo.position)})
                        </SelectItem>
                      ))}
                    <SelectItem value="0">Nenhum (Não pode aprovar)</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Define o nível hierárquico mais alto que este usuário pode aprovar solicitações.
                </p>
              </div>

              {canEditSpecialPermissions && (
                <div className="space-y-4 border-t pt-6">
                  <Label>Permissões Especiais</Label>
                  <div className="flex items-center space-x-2 pt-2">
                      <Switch 
                          id="can-manage-users" 
                          checked={canManageUsers} 
                          onCheckedChange={setCanManageUsers} 
                          disabled={!currentUser?.position === 'CEO' && !currentUser?.canManageUsers} // AQUI: Permite se o editor tiver a permissão
                      />
                      <Label htmlFor="can-manage-users">Pode gerenciar usuários</Label>
                  </div>
                  <div className="flex items-center space-x-2 pt-2">
                      <Switch 
                          id="can-delete" 
                          checked={canDeleteUsers} 
                          onCheckedChange={setCanDeleteUsers} 
                          disabled={!currentUser?.position === 'CEO' && !currentUser?.canDeleteUsers} 
                      />
                      <Label htmlFor="can-delete">Pode iniciar exclusão de usuários</Label>
                  </div>
                  <div className="flex items-center space-x-2 pt-2">
                      <Switch 
                          id="can-use-chat" 
                          checked={canUseChat} 
                          onCheckedChange={setCanUseChat} 
                          disabled={!currentUser?.position === 'CEO' && !currentUser?.canUseChat} 
                      />
                      <Label htmlFor="can-use-chat">Pode usar o Chat</Label>
                  </div>
                  <div className="flex items-center space-x-2 pt-2">
                      <Switch 
                          id="can-manage-modules" 
                          checked={canManageModules} 
                          onCheckedChange={setCanManageModules} 
                          disabled={!currentUser?.position === 'CEO'} // Mantém restrito ao CEO
                      />
                      <Label htmlFor="can-manage-modules">Pode gerenciar módulos</Label>
                  </div>
                  {!canEditSpecialPermissions && (
                      <p className="text-xs text-warning-foreground pt-2">
                          Você só pode editar as permissões que você mesmo possui.
                      </p>
                  )}
                </div>
              )}
            </div>

            {/* Colunas 3 & 4: Permissions Editor (Scrollable) */}
            <div className="space-y-4 md:col-span-2 lg:col-span-2">
              <h3 className="text-lg font-semibold">Controle de Acesso por Módulo</h3>
              <p className="text-sm text-muted-foreground">
                  Edite as permissões ativas do usuário. Desmarcar todas as permissões de um módulo o revoga.
              </p>
              
              {/* Clonar Permissões */}
              <PermissionCloner onClone={handleClonePermissions} />
              
              {/* Novo componente para adicionar módulos */}
              {canManageModulesPermission && ( // Usando a permissão canManageModules
                  <ModuleAdder 
                      approvedModuleKeys={approvedModuleKeys} 
                      onModuleAdd={handleAddModule} 
                  />
              )}

              <div className="h-[350px] rounded-md border p-4 space-y-4">
                  <div className="grid grid-cols-1 gap-4">
                      {approvedModulesList.length > 0 ? (
                          approvedModulesList.map((item) => {
                              const moduleKey = item.moduleKey;
                              const permissions = item.permissions;
                              const module = MODULES[moduleKey];
                              if (!module) return null;

                              const permissionKey = module.permissions[0]?.key;
                              const permissionDetails = PERMISSIONS.find(p => p.key === permissionKey);
                              
                              if (!permissionDetails) return null;

                              const grantedLevels = permissions;

                              return (
                                  <div key={moduleKey} className="p-4 rounded-lg border bg-card space-y-3">
                                      <div className="flex items-center justify-between">
                                          <span className="font-medium text-base">{module.name}</span>
                                          <AlertDialog>
                                              <AlertDialogTrigger asChild>
                                                  <Button variant="link" size="sm" className="text-destructive p-0 h-auto gap-1">
                                                      <X className="w-4 h-4" />
                                                      Revogar Módulo
                                                  </Button>
                                              </AlertDialogTrigger>
                                              <AlertDialogContent>
                                                  <AlertDialogHeader>
                                                      <AlertDialogTitle>Revogar Acesso?</AlertDialogTitle>
                                                      <AlertDialogDescription>
                                                          Você tem certeza que deseja revogar todas as permissões do módulo "{module.name}" para este usuário?
                                                      </AlertDialogDescription>
                                                  </AlertDialogHeader>
                                                  <AlertDialogFooter>
                                                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                                      <AlertDialogAction onClick={() => handleRevokeModule(moduleKey)}>
                                                          Sim, Revogar
                                                      </AlertDialogAction>
                                                  </AlertDialogFooter>
                                              </AlertDialogContent>
                                          </AlertDialog>
                                      </div>
                                      
                                      <div className="flex flex-wrap gap-4 pt-2 border-t">
                                          {permissionDetails.levels.map(level => {
                                              const isChecked = grantedLevels.includes(level);
                                              return (
                                                  <div key={level} className="flex items-center space-x-2 shrink-0">
                                                      <Checkbox
                                                          id={`${moduleKey}-${level}`}
                                                          checked={isChecked}
                                                          onCheckedChange={(checked) => handlePermissionToggle(moduleKey, level, checked as boolean)}
                                                      />
                                                      <Label 
                                                          htmlFor={`${moduleKey}-${level}`} 
                                                          className={cn(
                                                              "text-sm font-medium cursor-pointer whitespace-nowrap",
                                                              isChecked && "font-semibold text-foreground" // Aplica negrito e cor forte
                                                          )}
                                                      >
                                                          {PERMISSION_LABELS[level] || level}
                                                      </Label>
                                                  </div>
                                              );
                                          })}
                                      </div>
                                  </div>
                              );
                          })
                      ) : (
                          <p className="text-sm text-muted-foreground text-center py-4 col-span-full">Nenhum módulo aprovado para edição.</p>
                      )}
                  </div>
              </div>
            </div>
          </div>
        </ScrollArea>
        <DialogFooter className="pt-4 border-t">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>Cancelar</Button>
          <Button onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? "Salvando..." : "Salvar Alterações"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}