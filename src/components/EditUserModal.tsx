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
import { X, Check, ChevronsUpDown, Trash2, Copy, Plus } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { cn, formatPosition } from "@/lib/utils";
import { HIERARCHY_LEVELS, POSITIONS, getHierarchyByPosition, MODULES } from "@/lib/hierarchy";
import { PERMISSIONS } from "@/lib/permissions";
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

export function EditUserModal({ user, open, onClose }: EditUserModalProps) {
  const { updateUser, user: currentUser, stores, revokeModuleAccess, updateModulePermissions, allUsers } = useAuth();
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
  const [moduleToAdd, setModuleToAdd] = useState<ModuleKey | ''>('');
  const [userToCloneFrom, setUserToCloneFrom] = useState<string | ''>('');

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
    setModuleToAdd('');
    setUserToCloneFrom('');
  }, [user, open]);

  const defaultHierarchy = getHierarchyByPosition(position);
  const defaultApprovalLevel = defaultHierarchy.canApproveUpToLevel;
  
  // Filtra os níveis de aprovação disponíveis com base no nível do usuário logado
  const availableApprovalLevels = useMemo(() => {
      if (!currentUser) return [];
      
      const maxDelegableLevel = currentUser.canApproveUpToLevel ?? getHierarchyByPosition(currentUser.position).canApproveUpToLevel;
      
      return HIERARCHY_LEVELS
          .filter(levelInfo => levelInfo.level >= maxDelegableLevel)
          .sort((a, b) => a.level - b.level);
  }, [currentUser]);


  const approvedModulesList = useMemo(() => {
    return Object.entries(editablePermissions).map(([key, permissions]) => ({
        moduleKey: key as ModuleKey,
        permissions: permissions || [],
    }));
  }, [editablePermissions]);
  
  const approvedModuleKeys = useMemo(() => approvedModulesList.map(item => item.moduleKey), [approvedModulesList]);
  
  const availableModulesToAdd = useMemo(() => {
    const approvedSet = new Set(approvedModuleKeys);
    return Object.values(MODULES).filter(module => !approvedSet.has(module.key));
  }, [approvedModuleKeys]);
  
  const usersToCloneFromList = useMemo(() => {
    return allUsers.filter(u => u.id !== currentUser?.id && u.id !== user.id);
  }, [allUsers, currentUser, user]);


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

      const updatedLevels = [...currentLevels];

      if (updatedLevels.length > 0) {
        newPermissions[moduleKey] = updatedLevels;
      } else {
        newPermissions[moduleKey] = [];
      }
      
      return { ...newPermissions };
    });
  };

  const handleRevokeModule = async (moduleKey: ModuleKey) => {
    await revokeModuleAccess(user.id, moduleKey);
    setEditablePermissions(prev => {
        const newPermissions = { ...prev };
        delete newPermissions[moduleKey];
        return newPermissions;
    });
  };

  const handleAddModule = () => {
    if (!moduleToAdd) return;
    
    setEditablePermissions(prev => ({
        ...prev,
        [moduleToAdd]: [], 
    }));
    setModuleToAdd('');
  };
  
  const handleClonePermissions = () => {
      const sourceUser = usersToCloneFromList.find(u => u.id === userToCloneFrom);
      if (!sourceUser) return;
      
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
      setUserToCloneFrom('');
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
  
  const canEditSpecialPermissions = currentUser?.position === 'CEO';
  const canManageModulesPermission = currentUser?.canManageModules; 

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
                <Select 
                    value={position} 
                    onValueChange={(v) => setPosition(v as Position)}
                    disabled={!canEditSpecialPermissions} // Apenas CEO pode mudar o cargo
                >
                  <SelectTrigger 
                    id="position"
                    className="focus:ring-1 focus:ring-primary focus:ring-offset-0 bg-background"
                  >
                    <SelectValue placeholder="Selecione o cargo" />
                  </SelectTrigger>
                  <SelectContent className="z-[99999]">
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
                      className={cn(
                        "w-full justify-between h-auto bg-background",
                        "focus:ring-1 focus:ring-primary focus:ring-offset-0",
                        openStoreSelector && "bg-background"
                      )}
                      disabled={!canEditSpecialPermissions} // Apenas CEO pode mudar as lojas
                    >
                      <div className="flex gap-1 flex-wrap">
                        {storeIds.length > 0
                          ? storeIds.map(storeId => (
                              <Badge 
                                variant="secondary" 
                                key={storeId}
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
                  <PopoverContent className="w-[--radix-popover-trigger-width] p-0 z-[99999]">
                    <Command>
                      <CommandInput placeholder="Buscar loja..." />
                      <CommandList>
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
                  <Switch 
                    id="status" 
                    checked={isActive} 
                    onCheckedChange={setIsActive} 
                    disabled={!canEditSpecialPermissions} // Apenas CEO pode mudar o status
                  />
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
                  disabled={!canEditSpecialPermissions} // Apenas CEO pode delegar
                >
                  <SelectTrigger 
                    id="approval-level"
                    className="focus:ring-1 focus:ring-primary focus:ring-offset-0 bg-background"
                  >
                    <SelectValue placeholder="Definir nível de aprovação" />
                  </SelectTrigger>
                  <SelectContent className="z-[99999]">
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
                          disabled={!canEditSpecialPermissions} 
                      />
                      <Label htmlFor="can-manage-users">Pode gerenciar usuários</Label>
                  </div>
                  <div className="flex items-center space-x-2 pt-2">
                      <Switch 
                          id="can-delete" 
                          checked={canDeleteUsers} 
                          onCheckedChange={setCanDeleteUsers} 
                          disabled={!canEditSpecialPermissions} 
                      />
                      <Label htmlFor="can-delete">Pode iniciar exclusão de usuários</Label>
                  </div>
                  <div className="flex items-center space-x-2 pt-2">
                      <Switch 
                          id="can-use-chat" 
                          checked={canUseChat} 
                          onCheckedChange={setCanUseChat} 
                          disabled={!canEditSpecialPermissions} 
                      />
                      <Label htmlFor="can-use-chat">Pode usar o Chat</Label>
                  </div>
                  <div className="flex items-center space-x-2 pt-2">
                      <Switch 
                          id="can-manage-modules" 
                          checked={canManageModules} 
                          onCheckedChange={setCanManageModules} 
                          disabled={!canEditSpecialPermissions} 
                      />
                      <Label htmlFor="can-manage-modules">Pode gerenciar módulos</Label>
                  </div>
                </div>
              )}
            </div>

            {/* Colunas 3 & 4: Permissions Editor (Scrollable) */}
            <div className="space-y-4 md:col-span-2 lg:col-span-2">
              <h3 className="text-lg font-semibold">Controle de Acesso por Módulo</h3>
              <p className="text-sm text-muted-foreground">
                  Edite as permissões ativas do usuário. Desmarcar todas as permissões de um módulo o revoga.
              </p>
              
              {/* Clonar Permissões (Refatorado para Select) */}
              <div className="space-y-2">
                  <Label htmlFor="clone-user">Clonar Permissões de...</Label>
                  <div className="flex gap-2">
                      <Select 
                          value={userToCloneFrom} 
                          onValueChange={setUserToCloneFrom}
                          disabled={usersToCloneFromList.length === 0}
                      >
                          <SelectTrigger id="clone-user" className="flex-1 focus:ring-1 focus:ring-primary focus:ring-offset-0 bg-background">
                              <SelectValue placeholder="Selecione um usuário" />
                          </SelectTrigger>
                          <SelectContent className="z-[99999]">
                              {usersToCloneFromList.map((u) => (
                                  <SelectItem key={u.id} value={u.id}>
                                      {u.fullName} ({formatPosition(u.position)})
                                  </SelectItem>
                              ))}
                          </SelectContent>
                      </Select>
                      <Button 
                          onClick={handleClonePermissions} 
                          disabled={!userToCloneFrom}
                          variant="outline"
                          size="icon"
                          title="Clonar"
                      >
                          <Copy className="w-4 h-4" />
                      </Button>
                  </div>
              </div>
              
              {/* Adicionar Módulo (Refatorado para Select + Button) */}
              {canManageModulesPermission && ( 
                  <div className="space-y-2">
                      <Label htmlFor="add-module">Adicionar Módulo de Acesso</Label>
                      <div className="flex gap-2">
                          <Select 
                              value={moduleToAdd} 
                              onValueChange={(v) => setModuleToAdd(v as ModuleKey)}
                              disabled={availableModulesToAdd.length === 0}
                          >
                              <SelectTrigger id="add-module" className="flex-1 focus:ring-1 focus:ring-primary focus:ring-offset-0 bg-background">
                                  <SelectValue placeholder="Selecione um módulo" />
                              </SelectTrigger>
                              <SelectContent className="z-[99999]">
                                  {availableModulesToAdd.map((module) => (
                                      <SelectItem key={module.key} value={module.key}>
                                          {module.name}
                                      </SelectItem>
                                  ))}
                              </SelectContent>
                          </Select>
                          <Button 
                              onClick={handleAddModule} 
                              disabled={!moduleToAdd}
                              size="icon"
                              title="Adicionar"
                          >
                              <Plus className="w-4 h-4" />
                          </Button>
                      </div>
                  </div>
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