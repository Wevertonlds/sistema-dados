import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { useAuth } from "./AuthContext";
import { DocItem, AccessControl } from "@/types/documentation";
import { toast as sonnerToast } from "sonner";
import { User } from "@/types/auth";
import { PermissionLevel } from "@/types/auth";
import { differenceInDays } from "date-fns";
import { logAction } from "@/lib/logger"; // Importando o logger

interface DocumentationContextType {
  items: DocItem[];
  getItem: (id: string) => DocItem | undefined;
  getAccessibleItemsForUserInFolder: (folderId: string | null) => DocItem[];
  getFolderPath: (itemId: string | null) => DocItem[];
  createFolder: (name: string, parentId: string | null) => void;
  uploadFile: (file: { name: string, size: number, fileType: string }, parentId: string | null) => void;
  renameItem: (itemId: string, newName: string) => void;
  deleteItem: (itemIds: string | string[], permanent?: boolean) => Promise<void>; // Atualizado para aceitar string ou string[]
  updateAccess: (itemId: string, newAcl: AccessControl[]) => Promise<void>;
  canUserPerformAction: (item: DocItem, action: PermissionLevel) => boolean;
  moveItem: (itemId: string, newParentId: string | null) => DocItem | null;
  restoreItem: (itemIds: string | string[]) => void; // Atualizado para aceitar string ou string[]
  getRecentItems: () => DocItem[]; // NOVO
  getTrashItems: () => DocItem[]; // NOVO
}

const DocumentationContext = createContext<DocumentationContextType | undefined>(undefined);

const STORAGE_KEY = "documentation_items";
const TRASH_RETENTION_DAYS = 30;

// Função para excluir permanentemente itens (e seus filhos)
const deleteItemPermanently = (itemIds: string[], currentItems: DocItem[]): DocItem[] => {
    const itemsToDelete = new Set<string>(itemIds);
    const queue = [...itemIds];
    
    // Encontra todos os filhos recursivamente
    while (queue.length > 0) {
      const currentId = queue.shift()!;
      currentItems.forEach(item => {
        if (item.parentId === currentId && !itemsToDelete.has(item.id)) {
          itemsToDelete.add(item.id);
          if (item.type === 'folder') queue.push(item.id);
        }
      });
    }
    return currentItems.filter(item => !itemsToDelete.has(item.id));
};

export function DocumentationProvider({ children }: { children: ReactNode }) {
  const { user, allUsers, updateUser } = useAuth();
  const [items, setItems] = useState<DocItem[]>([]);

  // --- Inicialização e Limpeza da Lixeira ---
  useEffect(() => {
    try {
      const savedItems = localStorage.getItem(STORAGE_KEY);
      let initialItems: DocItem[] = [];
      
      if (savedItems) {
        initialItems = JSON.parse(savedItems);
      } else {
        const initialFolder: DocItem = {
          id: "root_folder_1",
          name: "Documentos da Empresa",
          type: "folder",
          parentId: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          ownerId: "ceo-default-user",
          lastModifiedBy: "ceo-default-user",
          accessControlList: undefined,
        };
        initialItems = [initialFolder];
        localStorage.setItem(STORAGE_KEY, JSON.stringify(initialItems));
      }
      
      // 1. Migração/Garantia de campos
      let migratedItems = initialItems.map(item => ({
          ...item,
          lastModifiedBy: item.lastModifiedBy || item.ownerId,
          isDeleted: item.isDeleted || false, // Garante que o campo existe
      })) as DocItem[];
      
      // 2. Limpeza da Lixeira (Exclusão permanente após 30 dias)
      const itemsToKeep = migratedItems.filter(item => {
          if (item.isDeleted && item.deletedAt) {
              const daysInTrash = differenceInDays(new Date(), new Date(item.deletedAt));
              if (daysInTrash >= TRASH_RETENTION_DAYS) {
                  // Excluir permanentemente
                  return false;
              }
          }
          return true;
      });
      
      // Se houve exclusões, salva o novo estado
      if (itemsToKeep.length < migratedItems.length) {
          sonnerToast.info("Lixeira Limpa", { description: "Itens expirados foram excluídos permanentemente." });
          saveItems(itemsToKeep);
      }
      
      setItems(itemsToKeep);
      
    } catch (error) {
      console.error("Failed to load documentation items from storage", error);
      setItems([]);
    }
  }, [user]);

  const saveItems = (updatedItems: DocItem[]) => {
    setItems(updatedItems);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedItems));
  };

  // --- Funções de Acesso e Permissão ---

  const canUserPerformAction = useCallback((item: DocItem, action: PermissionLevel): boolean => {
    if (!user) return false;
    
    // Itens na lixeira não podem ser acessados (exceto pelo próprio módulo da lixeira)
    if (item.isDeleted) return false; 
    
    if (user.position === 'CEO') return true;
    if (item.ownerId === user.id) return true;

    const modulePermissions = user.approvedModules.documentation || [];
    const hasModulePermission = modulePermissions.includes('FULL') || modulePermissions.includes(action);
    
    if (item.accessControlList === undefined) {
        return hasModulePermission;
    }

    const userAcl = item.accessControlList.find(acl => acl.userId === user.id);
    
    if (userAcl) {
        return userAcl.permission.includes(action);
    }
    
    return false; 
    
  }, [user]);

  const getItem = useCallback((id: string) => items.find(item => item.id === id), [items]);

  const getAccessibleItemsForUserInFolder = useCallback((folderId: string | null): DocItem[] => {
    if (!user) return [];

    // Filtra itens que não estão na lixeira
    const activeItems = items.filter(item => !item.isDeleted);

    // 1. Filtra itens que o usuário tem acesso (pelo menos VIEW)
    const accessibleItems = activeItems.filter(item => canUserPerformAction(item, 'VIEW'));
    const accessibleItemIds = new Set(accessibleItems.map(i => i.id));

    const itemsInFolder = accessibleItems.filter(item => {
      // Item está diretamente na pasta atual
      if (item.parentId === folderId) return true;
      
      // Condição de "raiz virtual": item está em outra pasta, mas a pasta pai não é acessível
      if (folderId === null && item.parentId !== null && !accessibleItemIds.has(item.parentId)) {
        return true;
      }
      
      return false;
    });

    return itemsInFolder.sort((a, b) => a.name.localeCompare(b.name));
  }, [items, user, canUserPerformAction]);

  const getFolderPath = useCallback((itemId: string | null): DocItem[] => {
    if (!itemId || !user) return [];
    
    const path: DocItem[] = [];
    let currentItem = items.find(item => item.id === itemId);
    
    while (currentItem) {
      if (canUserPerformAction(currentItem, 'VIEW')) {
        path.unshift(currentItem);
      } else {
        break;
      }
      currentItem = items.find(item => item.id === currentItem?.parentId);
    }
    return path;
  }, [items, user, canUserPerformAction]);
  
  // --- Rastreamento de Acesso ---
  const trackAccess = useCallback((itemId: string) => {
      if (!user) return;
      const updatedItems = items.map(item => 
          item.id === itemId ? {
              ...item,
              lastAccessedBy: user.id,
              lastAccessedAt: new Date().toISOString(),
          } : item
      );
      saveItems(updatedItems);
  }, [items, user]);

  const getRecentItems = useCallback((): DocItem[] => {
      if (!user) return [];
      
      // Filtra itens que o usuário acessou e que não estão na lixeira
      return items
          .filter(item => !item.isDeleted && item.lastAccessedBy === user.id && item.lastAccessedAt)
          .sort((a, b) => new Date(b.lastAccessedAt!).getTime() - new Date(a.lastAccessedAt!).getTime())
          .slice(0, 10); // Limita aos 10 mais recentes
  }, [items, user]);
  
  const getTrashItems = useCallback((): DocItem[] => {
      return items
          .filter(item => item.isDeleted)
          .sort((a, b) => new Date(b.deletedAt!).getTime() - new Date(a.deletedAt!).getTime());
  }, [items]);

  // --- Funções de Modificação ---

  const createFolder = (name: string, parentId: string | null) => {
    if (!user) return;
    const newFolder: DocItem = {
      id: Math.random().toString(36).substr(2, 9),
      name, type: "folder", parentId,
      createdAt: new Date().toISOString(), 
      updatedAt: new Date().toISOString(),
      ownerId: user.id, 
      lastModifiedBy: user.id,
      accessControlList: undefined,
    };
    saveItems([...items, newFolder]);
    logAction(user, "CREATE_FOLDER", { folderName: name, parentId });
    sonnerToast.success(`Pasta "${name}" criada com sucesso.`);
  };
  
  const uploadFile = (file: { name: string, size: number, fileType: string }, parentId: string | null) => {
    if (!user) return;
    
    const newFile: DocItem = {
      id: Math.random().toString(36).substr(2, 9),
      name: file.name,
      type: "file",
      parentId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ownerId: user.id,
      lastModifiedBy: user.id,
      fileType: file.fileType,
      size: file.size,
      accessControlList: undefined,
    };
    
    saveItems([...items, newFile]);
    logAction(user, "UPLOAD_FILE", { fileName: file.name, parentId, size: file.size });
    sonnerToast.success(`Arquivo "${file.name}" carregado com sucesso.`);
  };

  const renameItem = (itemId: string, newName: string) => {
    if (!user) return;
    const itemToRename = items.find(item => item.id === itemId);
    if (!itemToRename) return;
    
    const updatedItems = items.map(item =>
      item.id === itemId ? { 
          ...item, 
          name: newName, 
          updatedAt: new Date().toISOString(),
          lastModifiedBy: user.id,
      } : item
    );
    saveItems(updatedItems);
    logAction(user, "RENAME_ITEM", { itemId, oldName: itemToRename.name, newName });
    sonnerToast.success("Item renomeado com sucesso.");
  };

  // Atualizado para suportar exclusão em massa
  const deleteItem = (itemIds: string | string[], permanent: boolean = false): Promise<void> => {
    return new Promise((resolve) => {
        if (!user) {
            resolve();
            return;
        }
        
        const idsToDelete = Array.isArray(itemIds) ? itemIds : [itemIds];
        if (idsToDelete.length === 0) {
            resolve();
            return;
        }
        
        let updatedItems = [...items];
        const now = new Date().toISOString();
        
        if (permanent) {
            // Exclusão definitiva (Hard Delete)
            updatedItems = deleteItemPermanently(idsToDelete, updatedItems);
            saveItems(updatedItems);
            logAction(user, "DELETE_PERMANENTLY", { itemIds: idsToDelete });
            sonnerToast.warning(`${idsToDelete.length} item(s) excluído(s) permanentemente.`);
        } else {
            // Soft Delete (Mover para Lixeira)
            updatedItems = updatedItems.map(item => {
                if (idsToDelete.includes(item.id)) {
                    return {
                        ...item,
                        isDeleted: true,
                        deletedAt: now,
                        updatedAt: now,
                        lastModifiedBy: user.id,
                        originalParentId: item.parentId, // SALVA O PARENT ID ORIGINAL
                        // Remove parentId para que não apareça na navegação normal
                        parentId: null, 
                    };
                }
                return item;
            });
            saveItems(updatedItems);
            logAction(user, "MOVE_TO_TRASH", { itemIds: idsToDelete });
            sonnerToast.info(`${idsToDelete.length} item(s) movido(s) para a Lixeira.`);
        }
        resolve();
    });
  };
  
  // Atualizado para suportar restauração em massa
  const restoreItem = (itemIds: string | string[]) => {
      if (!user) return;
      
      const idsToRestore = Array.isArray(itemIds) ? itemIds : [itemIds];
      if (idsToRestore.length === 0) return;
      
      let updatedItems = [...items];
      let restoredCount = 0;
      
      updatedItems = updatedItems.map(item => {
          if (idsToRestore.includes(item.id) && item.isDeleted) {
              restoredCount++;
              
              // Determina o destino: originalParentId ou null (raiz) se o original não existir
              const targetParentId = item.originalParentId || null;
              
              // Verifica se a pasta de destino ainda existe e não está na lixeira
              const targetParent = targetParentId ? getItem(targetParentId) : null;
              const finalParentId = targetParent && !targetParent.isDeleted ? targetParentId : null;
              
              return {
                  ...item,
                  isDeleted: false,
                  deletedAt: undefined,
                  originalParentId: undefined, // Limpa o campo de origem
                  updatedAt: new Date().toISOString(),
                  lastModifiedBy: user.id,
                  parentId: finalParentId, // Restaura para a pasta de origem (ou raiz)
              };
          }
          return item;
      });
      
      saveItems(updatedItems);
      
      if (restoredCount > 0) {
          logAction(user, "RESTORE_ITEM", { itemIds: idsToRestore });
          sonnerToast.success(`${restoredCount} item(s) restaurado(s) com sucesso.`);
      }
  };

  const updateAccess = async (itemId: string, newAcl: AccessControl[]) => {
    if (!user) return;
    const aclToSave = newAcl.length > 0 ? newAcl : [];
    
    const updatedItems = items.map(item =>
      item.id === itemId ? { 
          ...item, 
          accessControlList: aclToSave, 
          updatedAt: new Date().toISOString(),
          lastModifiedBy: user.id,
      } : item
    );
    saveItems(updatedItems);
    logAction(user, "UPDATE_ACCESS", { itemId, aclCount: aclToSave.length });

    for (const entry of newAcl) {
      const targetUser = allUsers.find(u => u.id === entry.userId);
      if (targetUser && entry.permission.includes('VIEW') && !targetUser.approvedModules.documentation) {
        const newApprovedModules = { ...targetUser.approvedModules, documentation: ['VIEW'] as const };
        await updateUser(targetUser.id, { approvedModules: newApprovedModules });
        sonnerToast.info(`Módulo de Documentação ativado para ${targetUser.fullName}.`);
      }
    }
    sonnerToast.success("Permissões de acesso atualizadas.");
  };
  
  const moveItem = useCallback((itemId: string, newParentId: string | null): DocItem | null => {
    if (!user) return null;
    const itemToMove = items.find(i => i.id === itemId);
    const newParent = newParentId ? items.find(i => i.id === newParentId) : null;

    if (!itemToMove || itemToMove.isDeleted) {
        sonnerToast.error("Erro", { description: "Item de origem não encontrado ou está na lixeira." });
        return null;
    }
    
    if (newParent && newParent.type !== 'folder') {
        sonnerToast.error("Erro", { description: "O destino deve ser uma pasta." });
        return null;
    }
    
    if (itemToMove.type === 'folder' && newParentId) {
        let currentParentId: string | null = newParentId;
        while (currentParentId) {
            if (currentParentId === itemId) {
                sonnerToast.error("Erro", { description: "Não é possível mover uma pasta para dentro de si mesma ou de seus subdiretórios." });
                return null;
            }
            const parent = items.find(i => i.id === currentParentId);
            currentParentId = parent?.parentId || null;
        }
    }
    
    const isDuplicateName = items.some(i => 
        i.parentId === newParentId && 
        i.name === itemToMove.name && 
        i.id !== itemId &&
        !i.isDeleted // Verifica apenas itens ativos
    );
    
    if (isDuplicateName) {
        sonnerToast.error("Erro", { description: `Já existe um item chamado "${itemToMove.name}" na pasta de destino.` });
        return null;
    }

    const updatedItems = items.map(item => {
        if (item.id === itemId) {
            return { 
                ...item, 
                parentId: newParentId, 
                updatedAt: new Date().toISOString(),
                lastModifiedBy: user.id,
            };
        }
        return item;
    });

    saveItems(updatedItems);
    logAction(user, "MOVE_ITEM", { itemId, oldParentId: itemToMove.parentId, newParentId });
    return { ...itemToMove, parentId: newParentId };
  }, [items, saveItems, user]);


  return (
    <DocumentationContext.Provider
      value={{
        items,
        getItem,
        getAccessibleItemsForUserInFolder,
        getFolderPath,
        createFolder,
        uploadFile,
        renameItem,
        deleteItem,
        updateAccess,
        canUserPerformAction,
        moveItem,
        restoreItem,
        getRecentItems,
        getTrashItems,
      }}
    >
      {children}
    </DocumentationContext.Provider>
  );
}

export function useDocumentation() {
  const context = useContext(DocumentationContext);
  if (context === undefined) {
    throw new Error("useDocumentation must be used within a DocumentationProvider");
  }
  return context;
}