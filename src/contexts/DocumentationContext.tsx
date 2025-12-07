import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { useAuth } from "./AuthContext";
import { DocItem, AccessControl } from "@/types/documentation";
import { toast as sonnerToast } from "sonner";
import { User } from "@/types/auth";
import { PermissionLevel } from "@/types/auth";
import { differenceInDays } from "date-fns";
import { logAction } from "@/lib/logger";
import { v4 as uuidv4 } from 'uuid';

interface DocumentationContextType {
  items: DocItem[];
  getItem: (id: string) => DocItem | undefined;
  getAccessibleItemsForUserInFolder: (folderId: string | null) => DocItem[];
  getFolderPath: (itemId: string | null) => DocItem[];
  createFolder: (name: string, parentId: string | null) => void;
  uploadFile: (file: File, parentId: string | null, existingItem?: DocItem) => Promise<void>; // Alterado para receber o objeto File
  renameItem: (itemId: string, newName: string) => void;
  deleteItem: (itemIds: string | string[], permanent?: boolean) => Promise<void>;
  updateAccess: (itemId: string, newAcl: AccessControl[]) => Promise<void>;
  canUserPerformAction: (item: DocItem, action: PermissionLevel) => boolean;
  moveItem: (itemId: string, newParentId: string | null) => DocItem | null;
  restoreItem: (itemIds: string | string[]) => void;
  getRecentItems: () => DocItem[];
  getTrashItems: () => DocItem[];
  trackAccess: (itemId: string) => Promise<void>;
}

const DocumentationContext = createContext<DocumentationContextType | undefined>(undefined);

const DOCUMENTATION_STORAGE_KEY = "documentation_items";
const TRASH_RETENTION_DAYS = 30;

// Função auxiliar para carregar itens do localStorage
function loadItemsFromStorage(): DocItem[] {
    try {
        const itemsJson = localStorage.getItem(DOCUMENTATION_STORAGE_KEY);
        return itemsJson ? JSON.parse(itemsJson) : [];
    } catch {
        return [];
    }
}

// Função auxiliar para salvar itens no localStorage
function saveItemsToStorage(items: DocItem[]) {
    localStorage.setItem(DOCUMENTATION_STORAGE_KEY, JSON.stringify(items));
}

// Função auxiliar para converter File para Base64 (simulando Storage)
const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
        reader.readAsDataURL(file);
    });
};

export function DocumentationProvider({ children }: { children: ReactNode }) {
  const { user, allUsers, updateUser } = useAuth();
  const [items, setItems] = useState<DocItem[]>([]);

  // --- Loaders ---
  
  const loadItems = useCallback(() => {
    let loadedItems = loadItemsFromStorage();
    
    // 1. Limpeza da Lixeira (Exclusão permanente após 30 dias)
    const itemsToKeep = loadedItems.filter(item => {
        if (item.isDeleted && item.deletedAt) {
            const daysInTrash = differenceInDays(new Date(), new Date(item.deletedAt));
            if (daysInTrash >= TRASH_RETENTION_DAYS) {
                // Simula a exclusão do storage (remove o item)
                return false;
            }
        }
        return true;
    });
    
    if (itemsToKeep.length < loadedItems.length) {
        sonnerToast.info("Lixeira Limpa", { description: "Itens expirados foram excluídos permanentemente." });
    }

    setItems(itemsToKeep);
    saveItemsToStorage(itemsToKeep); // Salva a lista limpa
    
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  // --- Funções de Acesso e Permissão ---

  const canUserPerformAction = useCallback((item: DocItem, action: PermissionLevel): boolean => {
    if (!user) return false;
    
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

    const activeItems = items.filter(item => !item.isDeleted);

    const accessibleItems = activeItems.filter(item => canUserPerformAction(item, 'VIEW'));
    
    const itemsInFolder = accessibleItems.filter(item => {
      if (item.parentId === folderId) return true;
      
      // Se o item pai não for acessível, ele deve aparecer na raiz (null)
      if (folderId === null && item.parentId !== null) {
        const parent = getItem(item.parentId);
        if (!parent || !canUserPerformAction(parent, 'VIEW')) {
            return true;
        }
      }
      
      return false;
    });

    return itemsInFolder.sort((a, b) => a.name.localeCompare(b.name));
  }, [items, user, canUserPerformAction, getItem]);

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
  const trackAccess = useCallback(async (itemId: string) => {
      if (!user) return;
      
      const now = new Date().toISOString();
      
      setItems(prev => {
          const updatedItems = prev.map(item => 
              item.id === itemId ? {
                  ...item,
                  lastAccessedBy: user.id,
                  lastAccessedAt: now,
              } : item
          );
          saveItemsToStorage(updatedItems);
          return updatedItems;
      });
      
  }, [user]);

  const getRecentItems = useCallback((): DocItem[] => {
      if (!user) return [];
      
      return items
          .filter(item => !item.isDeleted && item.lastAccessedBy === user.id && item.lastAccessedAt)
          .sort((a, b) => new Date(b.lastAccessedAt!).getTime() - new Date(a.lastAccessedAt!).getTime())
          .slice(0, 10);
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
      id: uuidv4(),
      name, 
      type: "folder", 
      parentId,
      ownerId: user.id, 
      lastModifiedBy: user.id,
      accessControlList: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isDeleted: false,
    };
    
    setItems(prev => {
        const newItems = [...prev, newFolder];
        saveItemsToStorage(newItems);
        return newItems;
    });
    logAction(user, "CREATE_FOLDER", { folderName: name, parentId });
    sonnerToast.success(`Pasta "${name}" criada com sucesso.`);
  };
  
  const uploadFile = async (file: File, parentId: string | null, existingItem?: DocItem) => {
    if (!user) return;
    
    const fileExtension = file.name.split('.').pop()?.toLowerCase() || '';
    
    // Simula o upload: converte para Base64 e armazena no storagePath
    const base64Content = await fileToBase64(file);
    const storagePath = base64Content; // Usando o conteúdo base64 como "caminho" de armazenamento
    
    let newItems = loadItemsFromStorage();
    
    // 1. Se for substituição, remove o item antigo
    if (existingItem) {
        newItems = newItems.filter(item => item.id !== existingItem.id);
    }

    // 2. Cria o novo metadado
    const newFile: DocItem = {
      id: uuidv4(),
      name: file.name,
      type: "file",
      parentId,
      ownerId: user.id,
      lastModifiedBy: user.id,
      fileType: fileExtension,
      size: file.size,
      storagePath: storagePath,
      accessControlList: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isDeleted: false,
    };
    
    newItems = [...newItems, newFile];
    saveItemsToStorage(newItems);
    setItems(newItems);
    
    logAction(user, "UPLOAD_FILE", { fileName: file.name, parentId, size: file.size });
    sonnerToast.success(`Arquivo "${file.name}" carregado com sucesso.`);
  };

  const renameItem = (itemId: string, newName: string) => {
    if (!user) return;
    
    setItems(prev => {
        const updatedItems = prev.map(item => {
            if (item.id === itemId) {
                const updated = { 
                    ...item, 
                    name: newName, 
                    updatedAt: new Date().toISOString(),
                    lastModifiedBy: user.id,
                };
                logAction(user, "RENAME_ITEM", { itemId, oldName: item.name, newName });
                return updated;
            }
            return item;
        });
        saveItemsToStorage(updatedItems);
        return updatedItems;
    });
    sonnerToast.success("Item renomeado com sucesso.");
  };

  const deleteItem = async (itemIds: string | string[], permanent: boolean = false): Promise<void> => {
    if (!user) return;
    
    const idsToDelete = Array.isArray(itemIds) ? itemIds : [itemIds];
    if (idsToDelete.length === 0) return;
    
    setItems(prev => {
        let currentItems = [...prev];
        const allIdsToDelete = new Set<string>(idsToDelete);
        
        // Coleta todos os filhos para exclusão/movimentação em massa
        const queue = [...idsToDelete];
        while (queue.length > 0) {
            const currentId = queue.shift()!;
            currentItems.forEach(item => {
                if (item.parentId === currentId && !allIdsToDelete.has(item.id)) {
                    allIdsToDelete.add(item.id);
                    queue.push(item.id);
                }
            });
        }
        
        if (permanent) {
            // Exclusão definitiva (Hard Delete)
            const filteredItems = currentItems.filter(item => !allIdsToDelete.has(item.id));
            saveItemsToStorage(filteredItems);
            logAction(user, "DELETE_PERMANENTLY", { itemIds: idsToDelete });
            sonnerToast.warning(`${idsToDelete.length} item(s) excluído(s) permanentemente.`);
            return filteredItems;
        } else {
            // Soft Delete (Mover para Lixeira)
            const now = new Date().toISOString();
            const updatedItems = currentItems.map(item => {
                if (allIdsToDelete.has(item.id) && !item.isDeleted) {
                    return {
                        ...item,
                        isDeleted: true,
                        deletedAt: now,
                        updatedAt: now,
                        lastModifiedBy: user.id,
                        originalParentId: item.parentId,
                        parentId: null, // Move para a lixeira (raiz virtual)
                    };
                }
                return item;
            });
            saveItemsToStorage(updatedItems);
            logAction(user, "MOVE_TO_TRASH", { itemIds: idsToDelete });
            sonnerToast.info(`${idsToDelete.length} item(s) movido(s) para a Lixeira.`);
            return updatedItems;
        }
    });
  };
  
  const restoreItem = (itemIds: string | string[]) => {
      if (!user) return;
      
      const idsToRestore = Array.isArray(itemIds) ? itemIds : [itemIds];
      if (idsToRestore.length === 0) return;
      
      setItems(prev => {
          const now = new Date().toISOString();
          const updatedItems = prev.map(item => {
              if (idsToRestore.includes(item.id) && item.isDeleted) {
                  // Restaura para o parentId original ou para a raiz se o original não existir
                  const targetParentId = item.originalParentId || null;
                  const targetParent = targetParentId ? getItem(targetParentId) : null;
                  const finalParentId = targetParent && !targetParent.isDeleted ? targetParentId : null;
                  
                  return {
                      ...item,
                      isDeleted: false,
                      deletedAt: undefined,
                      originalParentId: undefined,
                      updatedAt: now,
                      lastModifiedBy: user.id,
                      parentId: finalParentId,
                  };
              }
              return item;
          });
          saveItemsToStorage(updatedItems);
          logAction(user, "RESTORE_ITEM", { itemIds: idsToRestore });
          sonnerToast.success(`${idsToRestore.length} item(s) restaurado(s) com sucesso.`);
          return updatedItems;
      });
  };

  const updateAccess = async (itemId: string, newAcl: AccessControl[]) => {
    if (!user) return;
    const aclToSave = newAcl.length > 0 ? newAcl : [];
    
    setItems(prev => {
        const updatedItems = prev.map(item => {
            if (item.id === itemId) {
                return {
                    ...item,
                    accessControlList: aclToSave,
                    updatedAt: new Date().toISOString(),
                    lastModifiedBy: user.id,
                };
            }
            return item;
        });
        saveItemsToStorage(updatedItems);
        return updatedItems;
    });
    
    logAction(user, "UPDATE_ACCESS", { itemId, aclCount: aclToSave.length });

    // Lógica de ativação de módulo (mantida)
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
    
    let itemToMove = getItem(itemId);
    if (!itemToMove || itemToMove.isDeleted) {
        sonnerToast.error("Erro", { description: "Item de origem não encontrado ou está na lixeira." });
        return null;
    }
    
    const newParent = newParentId ? getItem(newParentId) : null;

    if (newParent && newParent.type !== 'folder') {
        sonnerToast.error("Erro", { description: "O destino deve ser uma pasta." });
        return null;
    }
    
    // Verifica ciclo de dependência
    if (itemToMove.type === 'folder' && newParentId) {
        let currentParentId: string | null = newParentId;
        while (currentParentId) {
            if (currentParentId === itemId) {
                sonnerToast.error("Erro", { description: "Não é possível mover uma pasta para dentro de si mesma ou de seus subdiretórios." });
                return null;
            }
            const parent = getItem(currentParentId);
            currentParentId = parent?.parentId || null;
        }
    }
    
    // Verifica nome duplicado
    const isDuplicateName = items.some(i => 
        i.parentId === newParentId && 
        i.name === itemToMove!.name && 
        i.id !== itemId &&
        !i.isDeleted
    );
    
    if (isDuplicateName) {
        sonnerToast.error("Erro", { description: `Já existe um item chamado "${itemToMove.name}" na pasta de destino.` });
        return null;
    }

    let movedItem: DocItem | null = null;
    
    setItems(prev => {
        const updatedItems = prev.map(item => {
            if (item.id === itemId) {
                movedItem = {
                    ...item,
                    parentId: newParentId,
                    updatedAt: new Date().toISOString(),
                    lastModifiedBy: user.id,
                };
                return movedItem;
            }
            return item;
        });
        saveItemsToStorage(updatedItems);
        return updatedItems;
    });
    
    if (movedItem) {
        logAction(user, "MOVE_ITEM", { itemId, oldParentId: itemToMove.parentId, newParentId });
    }
    return movedItem;
  }, [items, user, getItem, canUserPerformAction]);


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
        trackAccess,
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