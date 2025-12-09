import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { useAuth } from "./AuthContext";
import { DocItem, AccessControl } from "@/types/documentation";
import { toast as sonnerToast } from "sonner";
import { PermissionLevel } from "@/types/auth";
import { logAction } from "@/lib/logger";
import { supabase } from "@/lib/supabase";
import { syncEngine } from "@/lib/syncEngine";
import { uploadFileToBucket } from "@/lib/storage";

interface DocumentationContextType {
  items: DocItem[];
  getItem: (id: string) => DocItem | undefined;
  getAccessibleItemsForUserInFolder: (folderId: string | null) => DocItem[];
  getFolderPath: (itemId: string | null) => DocItem[];
  createFolder: (name: string, parentId: string | null) => void;
  uploadFile: (file: File, parentId: string | null) => Promise<void>;
  renameItem: (itemId: string, newName: string) => void;
  deleteItem: (itemIds: string | string[], permanent?: boolean) => Promise<void>;
  updateAccess: (itemId: string, newAcl: AccessControl[]) => Promise<void>;
  canUserPerformAction: (item: DocItem, action: PermissionLevel) => boolean;
  moveItem: (itemId: string, newParentId: string | null) => DocItem | null;
  restoreItem: (itemIds: string | string[]) => void;
  getRecentItems: () => DocItem[];
  getTrashItems: () => DocItem[];
}

const DocumentationContext = createContext<DocumentationContextType | undefined>(undefined);

export function DocumentationProvider({ children }: { children: ReactNode }) {
  const { user, allUsers, updateUser } = useAuth();
  const [items, setItems] = useState<DocItem[]>([]);

  const loadItems = useCallback(async () => {
    try {
      const { data, error } = await supabase.from('documents').select('*');
      if (error) throw error;
      const mappedItems = data.map(d => ({
        id: d.id,
        name: d.name,
        type: d.type,
        parentId: d.parent_id,
        ownerId: d.owner_id,
        size: d.size,
        fileType: d.file_type,
        accessControlList: d.access_control_list,
        isDeleted: d.is_deleted,
        deletedAt: d.deleted_at,
        createdAt: d.created_at,
        updatedAt: d.updated_at,
        lastModifiedBy: d.last_modified_by
      })) as DocItem[];
      setItems(mappedItems);
    } catch (e) {
      console.warn("Offline loading documents", e);
    }
  }, []);

  useEffect(() => {
    loadItems();
    const interval = setInterval(loadItems, 30000); // Poll every 30s
    return () => clearInterval(interval);
  }, [loadItems]);

  const canUserPerformAction = useCallback((item: DocItem, action: PermissionLevel): boolean => {
    if (!user) return false;
    if (item.isDeleted) return false;
    if (user.position === 'CEO') return true;
    if (item.ownerId === user.id) return true;
    const modulePermissions = user.approvedModules.documentation || [];
    const hasModulePermission = modulePermissions.includes('FULL') || modulePermissions.includes(action);
    if (item.accessControlList === undefined) return hasModulePermission;
    const userAcl = item.accessControlList.find(acl => acl.userId === user.id);
    if (userAcl) return userAcl.permission.includes(action);
    return false;
  }, [user]);

  const getItem = useCallback((id: string) => items.find(item => item.id === id), [items]);

  const getAccessibleItemsForUserInFolder = useCallback((folderId: string | null): DocItem[] => {
    if (!user) return [];
    const activeItems = items.filter(item => !item.isDeleted);
    const accessibleItems = activeItems.filter(item => canUserPerformAction(item, 'VIEW'));
    const accessibleItemIds = new Set(accessibleItems.map(i => i.id));
    return accessibleItems.filter(item => {
      if (item.parentId === folderId) return true;
      if (folderId === null && item.parentId !== null && !accessibleItemIds.has(item.parentId)) return true;
      return false;
    }).sort((a, b) => a.name.localeCompare(b.name));
  }, [items, user, canUserPerformAction]);

  const getFolderPath = useCallback((itemId: string | null): DocItem[] => {
    if (!itemId || !user) return [];
    const path: DocItem[] = [];
    let currentItem = items.find(item => item.id === itemId);
    while (currentItem) {
      if (canUserPerformAction(currentItem, 'VIEW')) path.unshift(currentItem);
      else break;
      currentItem = items.find(item => item.id === currentItem?.parentId);
    }
    return path;
  }, [items, user, canUserPerformAction]);

  const getRecentItems = useCallback((): DocItem[] => {
    return []; // Implement lastAccessed logic if needed
  }, [items, user]);

  const getTrashItems = useCallback((): DocItem[] => {
    return items.filter(item => item.isDeleted);
  }, [items]);

  // --- Actions ---

  const createFolder = async (name: string, parentId: string | null) => {
    if (!user) return;
    const newFolder = {
      id: Math.random().toString(36).substr(2, 9),
      name, type: "folder", parent_id: parentId,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      owner_id: user.id,
      last_modified_by: user.id,
    };

    // Optimistic
    const mapped: DocItem = {
      id: newFolder.id, name: newFolder.name, type: "folder", parentId: newFolder.parent_id,
      createdAt: newFolder.created_at, updatedAt: newFolder.updated_at, ownerId: newFolder.owner_id, lastModifiedBy: newFolder.last_modified_by
    } as DocItem;

    setItems([...items, mapped]);
    await syncEngine.addToQueue('documents', 'CREATE', newFolder);
    sonnerToast.success(`Pasta "${name}" criada.`);
  };

  const uploadFile = async (file: File, parentId: string | null) => {
    if (!user) return;

    // Check bandwidth/offline
    if (!navigator.onLine) {
      sonnerToast.error("Você está offline. Uploads de arquivos não são permitidos offline.");
      return;
    }

    try {
      const fileExt = file.name.split('.').pop() || 'tmp';

      // Upload Blob to Supabase Storage
      // Use ID as filename (or folder structure)
      // We will generate ID first
      const newId = Math.random().toString(36).substring(2, 11);
      const fileNameInBucket = `${newId}.${fileExt}`;

      // This helper handles the blob upload
      const { publicUrl } = await uploadFileToBucket(file, 'documents', fileNameInBucket);

      const newFileRequest = {
        id: newId,
        name: file.name, type: "file", parent_id: parentId,
        file_type: fileExt, size: file.size,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        owner_id: user.id,
        last_modified_by: user.id,
        // We could store storage_path or public_url in DB if we expand schema.
        // For now, convention is documents/ID.ext or we rely on metadata.
        // But wait, if we download, we need the path.
        // Let's assume we can reconstruct path from ID + Ext if needed, or update schema later.
      };

      const mapped = {
        id: newFileRequest.id, name: newFileRequest.name, type: "file", parentId: newFileRequest.parent_id,
        fileType: newFileRequest.file_type, size: newFileRequest.size,
        createdAt: newFileRequest.created_at, updatedAt: newFileRequest.updated_at, ownerId: newFileRequest.owner_id, lastModifiedBy: newFileRequest.last_modified_by
      } as DocItem;

      setItems([...items, mapped]);
      await syncEngine.addToQueue('documents', 'CREATE', newFileRequest);
      sonnerToast.success(`Arquivo "${file.name}" carregado.`);
    } catch (e) {
      console.error("Upload error", e);
      sonnerToast.error("Erro ao fazer upload do arquivo.");
    }
  };

  const renameItem = async (itemId: string, newName: string) => {
    setItems(items.map(i => i.id === itemId ? { ...i, name: newName } : i));
    await syncEngine.addToQueue('documents', 'UPDATE', { id: itemId, name: newName });
    sonnerToast.success("Item renomeado.");
  };

  const deleteItem = async (itemIds: string | string[], permanent: boolean = false) => {
    const ids = Array.isArray(itemIds) ? itemIds : [itemIds];
    if (permanent) {
      setItems(items.filter(i => !ids.includes(i.id)));
      for (const id of ids) await syncEngine.addToQueue('documents', 'DELETE', { id });
    } else {
      setItems(items.map(i => ids.includes(i.id) ? { ...i, isDeleted: true } : i));
      for (const id of ids) await syncEngine.addToQueue('documents', 'UPDATE', { id, is_deleted: true, deleted_at: new Date().toISOString() });
    }
    sonnerToast.success("Itens excluídos.");
  };

  const restoreItem = async (itemIds: string | string[]) => {
    const ids = Array.isArray(itemIds) ? itemIds : [itemIds];
    setItems(items.map(i => ids.includes(i.id) ? { ...i, isDeleted: false } : i));
    for (const id of ids) await syncEngine.addToQueue('documents', 'UPDATE', { id, is_deleted: false });
    sonnerToast.success("Restaurado.");
  };

  const moveItem = (itemId: string, newParentId: string | null) => {
    // Stub implementation for update
    setItems(items.map(i => i.id === itemId ? { ...i, parentId: newParentId } : i));
    syncEngine.addToQueue('documents', 'UPDATE', { id: itemId, parent_id: newParentId });
    return items.find(i => i.id === itemId) || null;
  };

  const updateAccess = async (itemId: string, newAcl: AccessControl[]) => {
    setItems(items.map(i => i.id === itemId ? { ...i, accessControlList: newAcl } : i));
    await syncEngine.addToQueue('documents', 'UPDATE', { id: itemId, access_control_list: newAcl });
    sonnerToast.success("Acesso atualizado");
  };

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