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
  renameItem: (itemId: string, newName: string) => void;
  deleteItem: (itemId: string) => void;
  updateAccess: (itemId: string, newAcl: AccessControl[]) => Promise<void>;
  canUserPerformAction: (item: DocItem, action: PermissionLevel) => boolean; // NOVO
}

const DocumentationContext = createContext<DocumentationContextType | undefined>(undefined);

const STORAGE_KEY = "documentation_items";

export function DocumentationProvider({ children }: { children: ReactNode }) {
  const { user, allUsers, updateUser } = useAuth();
  const [items, setItems] = useState<DocItem[]>([]);

  useEffect(() => {
    try {
      const savedItems = localStorage.getItem(STORAGE_KEY);
      if (savedItems) {
        setItems(JSON.parse(savedItems));
      } else {
        const initialFolder: DocItem = {
          id: "root_folder_1",
          name: "Documentos da Empresa",
          type: "folder",
          parentId: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          ownerId: "ceo-default-user",
          accessControlList: [],
        };
        setItems([initialFolder]);
        localStorage.setItem(STORAGE_KEY, JSON.stringify([initialFolder]));
      }
    } catch (error) {
      console.error("Failed to load documentation items from storage", error);
      setItems([]);
    }
  }, []);

  const saveItems = (updatedItems: DocItem[]) => {
    setItems(updatedItems);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedItems));
  };

  const hasAccess = useCallback((item: DocItem, userId: string): boolean => {
    if (!userId) return false;
    if (item.ownerId === userId) return true;
    
    // Verifica se o usuário tem pelo menos a permissão VIEW no ACL do item
    return item.accessControlList?.some(acl => acl.userId === userId && acl.permission.includes('VIEW')) || false;
  }, []);
  
  // NOVO: Verifica se o usuário pode realizar uma ação específica no item
  const canUserPerformAction = useCallback((item: DocItem, action: PermissionLevel): boolean => {
    if (!user) return false;
    if (item.ownerId === user.id) return true; // Proprietário sempre pode tudo

    // 1. Verifica permissão de MÓDULO (Geral)
    const modulePermissions = user.approvedModules.documentation || [];
    const hasModulePermission = modulePermissions.includes('FULL') || modulePermissions.includes(action);
    
    // Se o item não tiver ACL, a permissão é definida pelo módulo.
    if (!item.accessControlList || item.accessControlList.length === 0) {
        return hasModulePermission;
    }

    // 2. Verifica permissão de ITEM (ACL)
    const userAcl = item.accessControlList.find(acl => acl.userId === user.id);
    
    if (userAcl) {
        // Se o ACL existe, ele define a permissão para este item.
        return userAcl.permission.includes(action);
    }
    
    // Se o ACL existe, mas o usuário não está listado, ele não tem permissão,
    // a menos que a permissão de módulo seja FULL (CEO/Admin).
    // No entanto, para Documentação, se o ACL está definido, ele deve ser explícito.
    // Vamos manter a regra de que se o ACL existe, o acesso é explícito.
    return false; 
    
  }, [user]);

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

  const getItem = useCallback((id: string) => items.find(item => item.id === id), [items]);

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
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      ownerId: user.id, accessControlList: [],
    };
    saveItems([...items, newFolder]);
    sonnerToast.success(`Pasta "${name}" criada com sucesso.`);
  };

  const renameItem = (itemId: string, newName: string) => {
    const updatedItems = items.map(item =>
      item.id === itemId ? { ...item, name: newName, updatedAt: new Date().toISOString() } : item
    );
    saveItems(updatedItems);
    sonnerToast.success("Item renomeado com sucesso.");
  };

  const deleteItem = (itemId: string) => {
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
    saveItems(items.filter(item => !itemsToDelete.has(item.id)));
    sonnerToast.warning("Item excluído com sucesso.");
  };

  const updateAccess = async (itemId: string, newAcl: AccessControl[]) => {
    const updatedItems = items.map(item =>
      item.id === itemId ? { ...item, accessControlList: newAcl, updatedAt: new Date().toISOString() } : item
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

  return (
    <DocumentationContext.Provider
      value={{
        items,
        getItem,
        getAccessibleItemsForUserInFolder,
        getFolderPath,
        createFolder,
        renameItem,
        deleteItem,
        updateAccess,
        canUserPerformAction, // EXPOSTO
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