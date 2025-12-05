import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { useAuth } from "./AuthContext";
import { DocItem, AccessControl } from "@/types/documentation";
import { toast as sonnerToast } from "sonner";
import { User } from "@/types/auth";
import { PermissionLevel } from "@/types/auth";

interface DocumentationContextType {
  items: DocItem[];
  getItem: (id: string) => DocItem | undefined;
  getAccessibleItemsForUserInFolder: (folderId: string | null) => DocItem[];
  getFolderPath: (itemId: string | null) => DocItem[];
  createFolder: (name: string, parentId: string | null) => void;
  uploadFile: (file: { name: string, size: number, fileType: string }, parentId: string | null) => void;
  renameItem: (itemId: string, newName: string) => void;
  deleteItem: (itemId: string) => Promise<void>;
  updateAccess: (itemId: string, newAcl: AccessControl[]) => Promise<void>;
  canUserPerformAction: (item: DocItem, action: PermissionLevel) => boolean;
  moveItem: (itemId: string, newParentId: string | null) => DocItem | null; // NOVO
}

const DocumentationContext = createContext<DocumentationContextType | undefined>(undefined);

const STORAGE_KEY = "documentation_items";

export function DocumentationProvider({ children }: { children: ReactNode }) {
  const { user, allUsers, updateUser } = useAuth();
  const [items, setItems] = useState<DocItem[]>([]);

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
          lastModifiedBy: "ceo-default-user", // Inicializando o novo campo
          accessControlList: undefined, // Alterado para herdar permissão de módulo
        };
        initialItems = [initialFolder];
        localStorage.setItem(STORAGE_KEY, JSON.stringify(initialItems));
      }
      
      // Migração/Garantia do campo lastModifiedBy
      const migratedItems = initialItems.map(item => ({
          ...item,
          lastModifiedBy: item.lastModifiedBy || item.ownerId,
      })) as DocItem[];
      
      setItems(migratedItems);
      
    } catch (error) {
      console.error("Failed to load documentation items from storage", error);
      setItems([]);
    }
  }, [user]);

  const saveItems = (updatedItems: DocItem[]) => {
    setItems(updatedItems);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedItems));
  };

  // NOVO: Verifica se o usuário pode realizar uma ação específica no item
  const canUserPerformAction = useCallback((item: DocItem, action: PermissionLevel): boolean => {
    if (!user) return false;
    
    // REGRA DO CEO: O CEO tem acesso total a tudo.
    if (user.position === 'CEO') return true;
    
    if (item.ownerId === user.id) return true; // Proprietário sempre pode tudo

    // 1. Verifica permissão de MÓDULO (Geral)
    const modulePermissions = user.approvedModules.documentation || [];
    const hasModulePermission = modulePermissions.includes('FULL') || modulePermissions.includes(action);
    
    // Se o ACL não foi definido (é undefined), usamos a permissão de módulo.
    if (item.accessControlList === undefined) {
        return hasModulePermission;
    }

    // 2. Se o ACL foi definido (mesmo que seja um array vazio []), ele prevalece.
    const userAcl = item.accessControlList.find(acl => acl.userId === user.id);
    
    if (userAcl) {
        // Se o usuário está no ACL, ele tem a permissão se o nível for incluído.
        return userAcl.permission.includes(action);
    }
    
    // Se o ACL existe, mas o usuário não está listado, ele não tem permissão.
    return false; 
    
  }, [user]);

  const getItem = useCallback((id: string) => items.find(item => item.id === id), [items]);

  const getAccessibleItemsForUserInFolder = useCallback((folderId: string | null): DocItem[] => {
    if (!user) return [];

    // Filtra itens que o usuário tem acesso (pelo menos VIEW)
    const accessibleItems = items.filter(item => canUserPerformAction(item, 'VIEW')); // Usamos a nova função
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
  }, [items, user, canUserPerformAction]); // Dependência atualizada

  const getFolderPath = useCallback((itemId: string | null): DocItem[] => {
    if (!itemId || !user) return [];
    
    const path: DocItem[] = [];
    let currentItem = items.find(item => item.id === itemId);
    
    while (currentItem) {
      if (canUserPerformAction(currentItem, 'VIEW')) { // Usamos a nova função
        path.unshift(currentItem);
      } else {
        // Se o usuário não tem acesso a uma pasta pai, paramos o caminho aqui.
        break;
      }
      currentItem = items.find(item => item.id === currentItem?.parentId);
    }
    return path;
  }, [items, user, canUserPerformAction]); // Dependência atualizada

  const createFolder = (name: string, parentId: string | null) => {
    if (!user) return;
    const newFolder: DocItem = {
      id: Math.random().toString(36).substr(2, 9),
      name, type: "folder", parentId,
      createdAt: new Date().toISOString(), 
      updatedAt: new Date().toISOString(),
      ownerId: user.id, 
      lastModifiedBy: user.id, // Atualiza o modificador
      accessControlList: undefined, // Alterado para undefined
    };
    saveItems([...items, newFolder]);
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
      lastModifiedBy: user.id, // Atualiza o modificador
      fileType: file.fileType,
      size: file.size,
      accessControlList: undefined, // Herda permissão de módulo
    };
    
    saveItems([...items, newFile]);
    sonnerToast.success(`Arquivo "${file.name}" carregado com sucesso.`);
  };

  const renameItem = (itemId: string, newName: string) => {
    if (!user) return;
    const updatedItems = items.map(item =>
      item.id === itemId ? { 
          ...item, 
          name: newName, 
          updatedAt: new Date().toISOString(),
          lastModifiedBy: user.id, // Atualiza o modificador
      } : item
    );
    saveItems(updatedItems);
    sonnerToast.success("Item renomeado com sucesso.");
  };

  const deleteItem = (itemId: string): Promise<void> => {
    return new Promise((resolve) => {
        const itemsToDelete = new Set<string>([itemId]);
        const queue = [itemId];
        while (queue.length > 0) {
          const currentId = queue.shift()!;
          items.forEach(item => {
            if (item.parentId === currentId) {
              itemsToDelete.add(item.id);
              if (item.type === 'folder') queue.push(item.id);
            }
          });
        }
        
        // Atualiza o estado e o localStorage
        const updatedItems = items.filter(item => !itemsToDelete.has(item.id));
        saveItems(updatedItems);
        
        // Resolve a Promise após a atualização do estado
        resolve();
        sonnerToast.warning("Item excluído com sucesso.");
    });
  };

  const updateAccess = async (itemId: string, newAcl: AccessControl[]) => {
    if (!user) return;
    // Se o ACL for vazio, definimos como [] para que a herança seja anulada.
    const aclToSave = newAcl.length > 0 ? newAcl : [];
    
    const updatedItems = items.map(item =>
      item.id === itemId ? { 
          ...item, 
          accessControlList: aclToSave, 
          updatedAt: new Date().toISOString(),
          lastModifiedBy: user.id, // Atualiza o modificador
      } : item
    );
    saveItems(updatedItems);

    // Lógica para conceder módulo automaticamente
    for (const entry of newAcl) {
      const targetUser = allUsers.find(u => u.id === entry.userId);
      // Se o usuário recebeu pelo menos VIEW no documento, garantimos que ele tenha o módulo de documentação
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

    if (!itemToMove) {
        sonnerToast.error("Erro", { description: "Item de origem não encontrado." });
        return null;
    }
    
    if (newParent && newParent.type !== 'folder') {
        sonnerToast.error("Erro", { description: "O destino deve ser uma pasta." });
        return null;
    }
    
    // 1. Verificação de ciclo (se for pasta)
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
    
    // 2. Verificação de nome duplicado no destino
    const isDuplicateName = items.some(i => 
        i.parentId === newParentId && 
        i.name === itemToMove.name && 
        i.id !== itemId
    );
    
    if (isDuplicateName) {
        sonnerToast.error("Erro", { description: `Já existe um item chamado "${itemToMove.name}" na pasta de destino.` });
        return null;
    }

    // 3. Executa a movimentação
    const updatedItems = items.map(item => {
        if (item.id === itemId) {
            return { 
                ...item, 
                parentId: newParentId, 
                updatedAt: new Date().toISOString(),
                lastModifiedBy: user.id, // Atualiza o modificador
            };
        }
        return item;
    });

    saveItems(updatedItems);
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
        moveItem, // EXPOSTO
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