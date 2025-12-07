import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { useAuth } from "./AuthContext";
import { DocItem, AccessControl } from "@/types/documentation";
import { toast as sonnerToast } from "sonner";
import { User } from "@/types/auth";
import { PermissionLevel } from "@/types/auth";
import { differenceInDays } from "date-fns";
import { logAction } from "@/lib/logger";
import { supabase } from "@/lib/supabase"; // Importando o Supabase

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
  trackAccess: (itemId: string) => Promise<void>; // Adicionado aqui
}

const DocumentationContext = createContext<DocumentationContextType | undefined>(undefined);

const TRASH_RETENTION_DAYS = 30;
const BUCKET_NAME = "documents"; // Nome do seu bucket

// Função auxiliar para mapear dados do Supabase para DocItem
const mapToDocItem = (data: any): DocItem => ({
    id: data.id,
    name: data.name,
    type: data.type,
    parentId: data.parent_id,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
    ownerId: data.owner_id,
    lastModifiedBy: data.last_modified_by,
    accessControlList: data.access_control_list,
    fileType: data.file_type,
    size: data.size,
    isDeleted: data.is_deleted,
    deletedAt: data.deleted_at,
    originalParentId: data.original_parent_id,
    lastAccessedBy: data.last_accessed_by,
    lastAccessedAt: data.last_accessed_at,
    storagePath: data.storage_path, // NOVO CAMPO
});

export function DocumentationProvider({ children }: { children: ReactNode }) {
  const { user, allUsers, updateUser } = useAuth();
  const [items, setItems] = useState<DocItem[]>([]);

  // --- Funções de Persistência (Supabase) ---
  
  const loadItems = useCallback(async () => {
    // Simplificando a query para evitar o erro 400
    const { data, error } = await supabase
        .from('documentation_items')
        .select('*');

    if (error) {
        console.error("Erro ao carregar itens de documentação:", error);
        return;
    }
    
    let loadedItems = data.map(mapToDocItem);
    
    // 1. Limpeza da Lixeira (Exclusão permanente após 30 dias)
    const itemsToKeep = loadedItems.filter(item => {
        if (item.isDeleted && item.deletedAt) {
            const daysInTrash = differenceInDays(new Date(), new Date(item.deletedAt));
            if (daysInTrash >= TRASH_RETENTION_DAYS) {
                // Excluir permanentemente (Supabase delete e Storage delete)
                if (item.storagePath) {
                    supabase.storage.from(BUCKET_NAME).remove([item.storagePath]);
                }
                supabase.from('documentation_items').delete().eq('id', item.id).then(() => {
                    // console.log(`Item ${item.id} excluído permanentemente do Supabase.`);
                });
                return false;
            }
        }
        return true;
    });
    
    if (itemsToKeep.length < loadedItems.length) {
        sonnerToast.info("Lixeira Limpa", { description: "Itens expirados foram excluídos permanentemente." });
    }

    setItems(itemsToKeep);
    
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
    const accessibleItemIds = new Set(accessibleItems.map(i => i.id));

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
      
      const { error } = await supabase
          .from('documentation_items')
          .update({
              last_accessed_by: user.id,
              last_accessed_at: new Date().toISOString(),
          })
          .eq('id', itemId);
          
      if (error) {
          console.error("Erro ao rastrear acesso:", error);
      }
      
      // Atualiza o estado local para refletir a mudança imediatamente
      setItems(prev => prev.map(item => 
          item.id === itemId ? {
              ...item,
              lastAccessedBy: user.id,
              lastAccessedAt: new Date().toISOString(),
          } : item
      ));
      
  }, [user]); // Depende apenas de 'user'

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

  const createFolder = async (name: string, parentId: string | null) => {
    if (!user) return;
    
    const newFolderData = {
      name, 
      type: "folder", 
      parent_id: parentId,
      owner_id: user.id, 
      last_modified_by: user.id,
      access_control_list: [], // Garante que ACL seja um array vazio
    };
    
    const { data, error } = await supabase
        .from('documentation_items')
        .insert([newFolderData])
        .select()
        .single();

    if (error) {
        sonnerToast.error("Erro ao criar pasta", { description: error.message });
        return;
    }
    
    setItems(prev => [...prev, mapToDocItem(data)]);
    logAction(user, "CREATE_FOLDER", { folderName: name, parentId });
    sonnerToast.success(`Pasta "${name}" criada com sucesso.`);
  };
  
  const uploadFile = async (file: File, parentId: string | null, existingItem?: DocItem) => {
    if (!user) return;
    
    const fileExtension = file.name.split('.').pop()?.toLowerCase() || '';
    // Garante que o caminho do storage seja único e bem definido
    const storagePath = `${user.id}/${parentId || 'root'}/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.]/g, '_')}`;
    
    // 1. Upload para o Supabase Storage
    const { error: uploadError } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(storagePath, file, {
            cacheControl: '3600',
            upsert: true,
        });

    if (uploadError) {
        sonnerToast.error("Erro no upload do arquivo", { description: uploadError.message });
        return;
    }
    
    // 2. Se for substituição, excluímos o registro antigo do banco de dados
    if (existingItem) {
        // Se o arquivo antigo tinha um storagePath diferente, removemos ele também
        if (existingItem.storagePath && existingItem.storagePath !== storagePath) {
            await supabase.storage.from(BUCKET_NAME).remove([existingItem.storagePath]);
        }
        await deleteItem(existingItem.id, true); // Hard delete do registro antigo
    }

    // 3. Insere o metadado no banco de dados
    const newFileData = {
      name: file.name,
      type: "file",
      parent_id: parentId,
      owner_id: user.id,
      last_modified_by: user.id,
      file_type: fileExtension,
      size: file.size,
      storage_path: storagePath, // Salva o caminho do storage
      access_control_list: [], // Garante que ACL seja um array vazio
    };
    
    const { data, error: dbError } = await supabase
        .from('documentation_items')
        .insert([newFileData])
        .select()
        .single();
        
    if (dbError) {
        // Se falhar ao salvar no DB, tentamos remover do storage para evitar lixo
        supabase.storage.from(BUCKET_NAME).remove([storagePath]);
        sonnerToast.error("Erro ao salvar metadados do arquivo", { description: dbError.message });
        return;
    }
    
    setItems(prev => [...prev, mapToDocItem(data)]);
    logAction(user, "UPLOAD_FILE", { fileName: file.name, parentId, size: file.size });
    sonnerToast.success(`Arquivo "${file.name}" carregado com sucesso.`);
  };

  const renameItem = async (itemId: string, newName: string) => {
    if (!user) return;
    const itemToRename = items.find(item => item.id === itemId);
    if (!itemToRename) return;
    
    // Se for um arquivo, o nome do arquivo no storage não muda, apenas o metadado.
    
    const { data, error } = await supabase
        .from('documentation_items')
        .update({ 
            name: newName, 
            updated_at: new Date().toISOString(),
            last_modified_by: user.id,
        })
        .eq('id', itemId)
        .select()
        .single();
        
    if (error) {
        sonnerToast.error("Erro ao renomear item", { description: error.message });
        return;
    }
    
    setItems(prev => prev.map(item => item.id === itemId ? mapToDocItem(data) : item));
    logAction(user, "RENAME_ITEM", { itemId, oldName: itemToRename.name, newName });
    sonnerToast.success("Item renomeado com sucesso.");
  };

  const deleteItem = async (itemIds: string | string[], permanent: boolean = false): Promise<void> => {
    if (!user) return;
    
    const idsToDelete = Array.isArray(itemIds) ? itemIds : [itemIds];
    if (idsToDelete.length === 0) return;
    
    const itemsToDelete = items.filter(item => idsToDelete.includes(item.id));
    
    if (permanent) {
        // Exclusão definitiva (Hard Delete)
        
        // 1. Coleta todos os caminhos de storage dos itens e seus filhos
        const allIdsToDelete = new Set<string>(idsToDelete);
        const storagePaths: string[] = [];
        const queue = [...idsToDelete];
        
        while (queue.length > 0) {
          const currentId = queue.shift()!;
          const currentItem = items.find(i => i.id === currentId);
          
          if (currentItem?.storagePath) {
              storagePaths.push(currentItem.storagePath);
          }
          
          items.forEach(item => {
            if (item.parentId === currentId && !allIdsToDelete.has(item.id)) {
              allIdsToDelete.add(item.id);
              queue.push(item.id);
            }
          });
        }
        
        // 2. Remove do Supabase Storage
        if (storagePaths.length > 0) {
            const { error: storageError } = await supabase.storage.from(BUCKET_NAME).remove(storagePaths);
            if (storageError) {
                console.error("Erro ao remover arquivos do storage:", storageError);
                // Continuamos com a exclusão do DB mesmo com erro no storage
            }
        }
        
        // 3. Remove do Supabase DB
        const { error: dbError } = await supabase
            .from('documentation_items')
            .delete()
            .in('id', Array.from(allIdsToDelete));
            
        if (dbError) {
            sonnerToast.error("Erro na exclusão permanente", { description: dbError.message });
            return;
        }
        
        // 4. Atualiza o estado local
        setItems(prev => prev.filter(item => !allIdsToDelete.has(item.id)));
        
        logAction(user, "DELETE_PERMANENTLY", { itemIds: idsToDelete });
        sonnerToast.warning(`${idsToDelete.length} item(s) excluído(s) permanentemente.`);
        
    } else {
        // Soft Delete (Mover para Lixeira)
        const now = new Date().toISOString();
        
        // 1. Prepara os updates para salvar o parentId original
        const updates = itemsToDelete.map(item => ({
            id: item.id,
            is_deleted: true,
            deleted_at: now,
            updated_at: now,
            last_modified_by: user.id,
            original_parent_id: item.parentId, // Salva o parentId original
            parent_id: null, 
        }));
        
        // 2. Executa a atualização em massa no Supabase
        const { data, error } = await supabase
            .from('documentation_items')
            .upsert(updates)
            .select();
            
        if (error) {
            sonnerToast.error("Erro ao mover para lixeira", { description: error.message });
            return;
        }
        
        const updatedItems = data.map(mapToDocItem);
        
        setItems(prev => prev.map(item => {
            const updated = updatedItems.find(u => u.id === item.id);
            return updated || item;
        }));
        
        logAction(user, "MOVE_TO_TRASH", { itemIds: idsToDelete });
        sonnerToast.info(`${idsToDelete.length} item(s) movido(s) para a Lixeira.`);
    }
  };
  
  const restoreItem = async (itemIds: string | string[]) => {
      if (!user) return;
      
      const idsToRestore = Array.isArray(itemIds) ? itemIds : [itemIds];
      if (idsToRestore.length === 0) return;
      
      const now = new Date().toISOString();
      
      // 1. Busca os itens para determinar o parentId de destino
      const itemsToRestore = items.filter(item => idsToRestore.includes(item.id) && item.isDeleted);
      
      const updates = itemsToRestore.map(item => {
          const targetParentId = item.originalParentId || null;
          const targetParent = targetParentId ? getItem(targetParentId) : null;
          // Se a pasta original não existir ou estiver na lixeira, move para a raiz (null)
          const finalParentId = targetParent && !targetParent.isDeleted ? targetParentId : null;
          
          return {
              id: item.id,
              is_deleted: false,
              deleted_at: null,
              original_parent_id: null,
              updated_at: now,
              last_modified_by: user.id,
              parent_id: finalParentId,
          };
      });
      
      // 2. Executa a atualização em massa no Supabase
      const { data, error } = await supabase
          .from('documentation_items')
          .upsert(updates)
          .select();
          
      if (error) {
          sonnerToast.error("Erro ao restaurar itens", { description: error.message });
          return;
      }
      
      const restoredItems = data.map(mapToDocItem);
      
      setItems(prev => prev.map(item => {
          const restored = restoredItems.find(r => r.id === item.id);
          return restored || item;
      }));
      
      if (restoredItems.length > 0) {
          logAction(user, "RESTORE_ITEM", { itemIds: idsToRestore });
          sonnerToast.success(`${restoredItems.length} item(s) restaurado(s) com sucesso.`);
      }
  };

  const updateAccess = async (itemId: string, newAcl: AccessControl[]) => {
    if (!user) return;
    const aclToSave = newAcl.length > 0 ? newAcl : [];
    
    const { data, error } = await supabase
        .from('documentation_items')
        .update({ 
            access_control_list: aclToSave, 
            updated_at: new Date().toISOString(),
            last_modified_by: user.id,
        })
        .eq('id', itemId)
        .select()
        .single();
        
    if (error) {
        sonnerToast.error("Erro ao atualizar acesso", { description: error.message });
        return;
    }
    
    setItems(prev => prev.map(item => item.id === itemId ? mapToDocItem(data) : item));
    logAction(user, "UPDATE_ACCESS", { itemId, aclCount: aclToSave.length });

    for (const entry of newAcl) {
      const targetUser = allUsers.find(u => u.id === entry.userId);
      if (targetUser && entry.permission.includes('VIEW') && !targetUser.approvedModules.documentation) {
        const newApprovedModules = { ...targetUser.approvedModules, documentation: ['VIEW'] as const };
        // Note: updateUser no AuthContext precisa ser capaz de lidar com a atualização de approvedModules
        await updateUser(targetUser.id, { approvedModules: newApprovedModules });
        sonnerToast.info(`Módulo de Documentação ativado para ${targetUser.fullName}.`);
      }
    }
    sonnerToast.success("Permissões de acesso atualizadas.");
  };
  
  const moveItem = useCallback(async (itemId: string, newParentId: string | null): Promise<DocItem | null> => {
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
        !i.isDeleted
    );
    
    if (isDuplicateName) {
        sonnerToast.error("Erro", { description: `Já existe um item chamado "${itemToMove.name}" na pasta de destino.` });
        return null;
    }

    const { data, error } = await supabase
        .from('documentation_items')
        .update({ 
            parent_id: newParentId, 
            updated_at: new Date().toISOString(),
            last_modified_by: user.id,
        })
        .eq('id', itemId)
        .select()
        .single();
        
    if (error) {
        sonnerToast.error("Erro ao mover item", { description: error.message });
        return null;
    }
    
    const movedItem = mapToDocItem(data);
    
    setItems(prev => prev.map(item => item.id === itemId ? movedItem : item));
    logAction(user, "MOVE_ITEM", { itemId, oldParentId: itemToMove.parentId, newParentId });
    return movedItem;
  }, [items, user]);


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
        trackAccess, // Garantindo que trackAccess seja exportado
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