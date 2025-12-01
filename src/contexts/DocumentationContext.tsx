import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { useAuth } from "./AuthContext";
import { DocItem, AccessControl } from "@/types/documentation";
import { toast as sonnerToast } from "sonner";

interface DocumentationContextType {
  items: DocItem[];
  getItem: (id: string) => DocItem | undefined;
  getItemsInFolder: (folderId: string | null) => DocItem[];
  getFolderPath: (itemId: string | null) => DocItem[];
  createFolder: (name: string, parentId: string | null) => void;
  renameItem: (itemId: string, newName: string) => void;
  deleteItem: (itemId: string) => void;
  updateAccess: (itemId: string, newAcl: AccessControl[]) => void;
}

const DocumentationContext = createContext<DocumentationContextType | undefined>(undefined);

const STORAGE_KEY = "documentation_items";

export function DocumentationProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<DocItem[]>([]);

  useEffect(() => {
    try {
      const savedItems = localStorage.getItem(STORAGE_KEY);
      if (savedItems) {
        setItems(JSON.parse(savedItems));
      } else {
        // Seed with initial data if nothing is in storage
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

  const getItem = useCallback((id: string) => items.find(item => item.id === id), [items]);

  const getItemsInFolder = useCallback((folderId: string | null) => {
    return items.filter(item => item.parentId === folderId).sort((a, b) => a.name.localeCompare(b.name));
  }, [items]);

  const getFolderPath = useCallback((itemId: string | null): DocItem[] => {
    if (!itemId) return [];
    const path: DocItem[] = [];
    let currentItem = items.find(item => item.id === itemId);
    while (currentItem) {
      path.unshift(currentItem);
      currentItem = items.find(item => item.id === currentItem?.parentId);
    }
    return path;
  }, [items]);

  const createFolder = (name: string, parentId: string | null) => {
    if (!user) {
      sonnerToast.error("Você precisa estar logado para criar uma pasta.");
      return;
    }
    const newFolder: DocItem = {
      id: Math.random().toString(36).substr(2, 9),
      name,
      type: "folder",
      parentId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ownerId: user.id,
      accessControlList: [],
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
    // Recursive deletion for folders
    const itemsToDelete = new Set<string>([itemId]);
    const queue = [itemId];

    while (queue.length > 0) {
      const currentId = queue.shift();
      const children = items.filter(item => item.parentId === currentId);
      for (const child of children) {
        itemsToDelete.add(child.id);
        if (child.type === 'folder') {
          queue.push(child.id);
        }
      }
    }

    const updatedItems = items.filter(item => !itemsToDelete.has(item.id));
    saveItems(updatedItems);
    sonnerToast.warning("Item excluído com sucesso.");
  };

  const updateAccess = (itemId: string, newAcl: AccessControl[]) => {
    const updatedItems = items.map(item =>
      item.id === itemId ? { ...item, accessControlList: newAcl, updatedAt: new Date().toISOString() } : item
    );
    saveItems(updatedItems);
    sonnerToast.success("Permissões de acesso atualizadas.");
  };

  return (
    <DocumentationContext.Provider
      value={{
        items,
        getItem,
        getItemsInFolder,
        getFolderPath,
        createFolder,
        renameItem,
        deleteItem,
        updateAccess,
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