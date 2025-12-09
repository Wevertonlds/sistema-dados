import { useState, useMemo, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useDocumentation } from "@/contexts/DocumentationContext";
import { DocItem } from "@/types/documentation";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { ChevronRight, Search, Clock, Trash2, MoreVertical, Edit } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { FileIcon } from "./FileIcon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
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

interface NodeProps {
  item: DocItem;
  childrenMap: Map<string | null, DocItem[]>;
  level: number;
  currentFolderId: string | null;
  openFolders: Set<string>;
  setOpenFolders: React.Dispatch<React.SetStateAction<Set<string>>>;
  onFolderSelect?: () => void; // Usado para fechar menus (mobile)
  onFolderClick?: (folderId: string | null) => void; // NOVO: Usado para selecionar o ID
  selectedFolderId?: string | null; // NOVO: ID da pasta selecionada no modal
}

function Node({ item, childrenMap, level, currentFolderId, openFolders, setOpenFolders, onFolderSelect, onFolderClick, selectedFolderId }: NodeProps) {
  const { canUserPerformAction, deleteItem, renameItem } = useDocumentation();
  const [isRenaming, setIsRenaming] = useState(false);
  const [newName, setNewName] = useState(item.name);
  
  const isFolder = item.type === 'folder';
  const children = isFolder ? (childrenMap.get(item.id) || []) : [];
  const isOpen = openFolders.has(item.id);
  
  // Determina se o item está ativo (para navegação) ou selecionado (para modal)
  const isActive = onFolderClick 
    ? selectedFolderId === item.id 
    : currentFolderId === item.id;
    
  const canEditItem = isFolder && canUserPerformAction(item, 'EDIT');
  const canDeleteItem = isFolder && canUserPerformAction(item, 'DELETE');

  const handleToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setOpenFolders(prev => {
      const newSet = new Set(prev);
      if (newSet.has(item.id)) {
        newSet.delete(item.id);
      } else {
        newSet.add(item.id);
      }
      return newSet;
    });
  };

  const linkTo = isFolder ? `/documentation?folderId=${item.id}` : `/documentation?folderId=${item.parentId || ''}`;

  const handleLinkClick = (e: React.MouseEvent) => {
    if (isFolder) {
      if (onFolderClick) {
        e.preventDefault(); // Previne a navegação padrão se houver um seletor de pasta
        onFolderClick(item.id);
      }
      if (onFolderSelect) {
        onFolderSelect();
      }
    }
  };
  
  const handleMoveToTrash = () => {
      deleteItem(item.id, false); // Soft delete
  };
  
  const handleStartRename = (e: React.MouseEvent) => {
      e.preventDefault();
      if (!canEditItem) return;
      setNewName(item.name);
      setIsRenaming(true);
  };
  
  const handleRenameSubmit = (e?: React.FormEvent) => {
      e?.preventDefault();
      if (!canEditItem || !newName.trim() || newName === item.name) {
          setIsRenaming(false);
          return;
      }
      renameItem(item.id, newName.trim());
      setIsRenaming(false);
  };

  return (
    <div className="relative">
      <Link
        to={linkTo}
        onClick={handleLinkClick}
        className={cn(
          "flex items-center rounded-md pr-2 group transition-colors",
          // Aplica o novo estilo de destaque
          isActive && isFolder && "dyad-active-link",
          // Remove o padding padrão do Link e aplica o padding-right
          "px-0 py-0",
          // Estilo de seleção se estiver no modo modal
          onFolderClick && isFolder && "cursor-pointer hover:bg-muted" 
        )}
        style={{ paddingLeft: `${level * 1.25}rem` }}
      >
        {isFolder && children.length > 0 && (
          <Button variant="ghost" size="icon" onClick={handleToggle} className="h-8 w-8 shrink-0">
            <ChevronRight className={cn("h-4 w-4 transition-transform", isOpen && "rotate-90")} />
          </Button>
        )}
        <div
          className={cn(
            "flex flex-1 items-center gap-2 py-2 text-sm font-medium min-w-0",
            // Ajusta o padding-left para compensar a barra vertical, se não estiver ativo
            !isActive && "pl-3",
            isFolder && children.length === 0 && "ml-8",
            !isFolder && "ml-8"
          )}
        >
          <FileIcon item={item} className="h-4 w-4 shrink-0" />
          
          {isRenaming ? (
              <form onSubmit={handleRenameSubmit} onBlur={handleRenameSubmit} className="flex-1">
                  <Input
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      autoFocus
                      className="h-7 w-full text-sm bg-background text-foreground"
                      onKeyDown={(e) => {
                          if (e.key === 'Escape') setIsRenaming(false);
                      }}
                  />
              </form>
          ) : (
              <span className="truncate group-hover:underline">{item.name}</span>
          )}
        </div>
        
        {/* Menu de Ações (Três Pontos) */}
        {isFolder && !onFolderClick && !isRenaming && (
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                        onClick={(e) => e.preventDefault()} // Previne a navegação ao abrir o menu
                    >
                        <MoreVertical className="w-4 h-4" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    {canEditItem && (
                        <DropdownMenuItem onSelect={handleStartRename}>
                            <Edit className="w-4 h-4 mr-2" /> Renomear
                        </DropdownMenuItem>
                    )}
                    
                    {canDeleteItem && (
                        <>
                            {canEditItem && <DropdownMenuSeparator />}
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <DropdownMenuItem 
                                        onSelect={(e) => e.preventDefault()}
                                        className="text-destructive focus:bg-destructive/10"
                                    >
                                        <Trash2 className="w-4 h-4 mr-2" /> Excluir Pasta
                                    </DropdownMenuItem>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>Mover para Lixeira?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            A pasta "{item.name}" e todo o seu conteúdo serão movidos para a lixeira.
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                        <AlertDialogAction onClick={handleMoveToTrash}>
                                            Sim, Mover para Lixeira
                                        </AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </>
                    )}
                </DropdownMenuContent>
            </DropdownMenu>
        )}
      </Link>
      {isFolder && isOpen && children.map(child => (
        <Node
          key={child.id}
          item={child}
          childrenMap={childrenMap}
          level={level + 1}
          currentFolderId={currentFolderId}
          openFolders={openFolders}
          setOpenFolders={setOpenFolders}
          onFolderSelect={onFolderSelect}
          onFolderClick={onFolderClick}
          selectedFolderId={selectedFolderId}
        />
      ))}
    </div>
  );
}

interface FolderTreeProps {
  onFolderSelect?: () => void; // Usado para fechar o sheet (mobile)
  onFolderClick?: (folderId: string | null) => void; // NOVO: Usado para selecionar o ID da pasta
  selectedFolderId?: string | null; // NOVO: ID da pasta selecionada no modal
  isTrashDropTarget?: boolean; // NOVO: Indica se a lixeira está sendo arrastada
  onTrashDrop?: (itemId: string) => void; // NOVO: Handler para soltar na lixeira
}

export function FolderTree({ onFolderSelect, onFolderClick, selectedFolderId, isTrashDropTarget, onTrashDrop }: FolderTreeProps) {
  const { items, canUserPerformAction } = useDocumentation();
  const [searchParams] = useSearchParams();
  const currentFolderId = searchParams.get("folderId") || null;
  const [openFolders, setOpenFolders] = useState<Set<string>>(new Set());
  const [searchTerm, setSearchTerm] = useState("");
  const [isTrashDragOver, setIsTrashDragOver] = useState(false);

  const { rootItems, childrenMap, allVisibleFolderIds } = useMemo(() => {
    const lowerCaseSearchTerm = searchTerm.toLowerCase().trim();
    
    // Filtra itens que não estão na lixeira
    const activeItems = items.filter(item => !item.isDeleted);

    if (!lowerCaseSearchTerm) {
      const folders = activeItems.filter(item => item.type === 'folder');
      const map = new Map<string | null, DocItem[]>();
      
      // Inclui a raiz virtual (null) se estivermos no modo de seleção de pasta
      if (onFolderClick) {
          map.set(null, [{ 
              id: 'root_virtual', 
              name: 'Raiz (Meus Documentos)', 
              type: 'folder', 
              parentId: null, 
              createdAt: '', 
              updatedAt: '', 
              ownerId: '',
              lastModifiedBy: '',
              accessControlList: undefined,
          } as DocItem]);
      }
      
      folders.forEach(folder => {
        if (!map.has(folder.parentId)) {
          map.set(folder.parentId, []);
        }
        map.get(folder.parentId)!.push(folder);
      });
      
      // Garante que os itens da raiz sejam apenas pastas (exceto o item virtual)
      const root = map.get(null) || [];
      map.set(null, root.filter(item => item.type === 'folder'));
      
      return {
        rootItems: map.get(null) || [],
        childrenMap: map,
        allVisibleFolderIds: new Set(folders.map(f => f.id))
      };
    }

    const visibleItemIds = new Set<string>();
    const itemsById = new Map(activeItems.map(item => [item.id, item]));

    activeItems.forEach(item => {
      if (item.name.toLowerCase().includes(lowerCaseSearchTerm)) {
        visibleItemIds.add(item.id);
        let current = itemsById.get(item.parentId || '');
        while (current) {
          visibleItemIds.add(current.id);
          current = itemsById.get(current.parentId || '');
        }
      }
    });

    const visibleItems = activeItems.filter(item => visibleItemIds.has(item.id));
    const map = new Map<string | null, DocItem[]>();
    const allFolderIds = new Set<string>();

    visibleItems.forEach(item => {
      if (item.type === 'folder') {
        allFolderIds.add(item.id);
      }
      if (!map.has(item.parentId)) {
        map.set(item.parentId, []);
      }
      map.get(item.parentId)!.push(item);
    });

    return {
      rootItems: map.get(null) || [],
      childrenMap: map,
      allVisibleFolderIds: allFolderIds
    };
  }, [items, searchTerm, onFolderClick]);

  useEffect(() => {
    if (searchTerm) {
      setOpenFolders(allVisibleFolderIds);
    } else {
      if (currentFolderId) {
        const path = new Set<string>();
        let current = items.find(i => i.id === currentFolderId);
        while (current && current.parentId) {
          path.add(current.parentId);
          current = items.find(i => i.id === current.parentId);
        }
        setOpenFolders(prev => new Set([...Array.from(prev), ...Array.from(path)]));
      }
    }
  }, [currentFolderId, items, searchTerm, allVisibleFolderIds]);

  // Se estiver no modo de seleção de pasta (modal), usamos o ID selecionado localmente
  const activeFolderId = onFolderClick ? selectedFolderId : currentFolderId;
  
  // Verifica se estamos na raiz, recentes ou lixeira
  const isRoot = !activeFolderId;
  const isRecent = activeFolderId === 'recent';
  const isTrash = activeFolderId === 'trash';
  
  // --- Drag and Drop na Lixeira ---
  const handleDragOverTrash = (e: React.DragEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setIsTrashDragOver(true);
  };

  const handleDragLeaveTrash = () => {
    setIsTrashDragOver(false);
  };

  const handleDropTrash = (e: React.DragEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    setIsTrashDragOver(false);

    const draggedItemId = e.dataTransfer.getData("itemId");
    if (!draggedItemId) return;
    
    const draggedItem = items.find(i => i.id === draggedItemId);
    if (!draggedItem) return;
    
    // Verifica se o usuário pode deletar o item
    if (!canUserPerformAction(draggedItem, 'DELETE')) {
        sonnerToast.error("Acesso Negado", { description: `Você não tem permissão para excluir o item "${draggedItem.name}".` });
        return;
    }

    if (onTrashDrop) {
        onTrashDrop(draggedItemId);
    }
  };

  return (
    <div className="p-2 flex flex-col h-full">
      <div className="relative mb-2">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar em documentos..."
          className="pl-8"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>
      <ScrollArea className="flex-1">
        <div className="space-y-1">
          
          {/* Seções Especiais */}
          <Link
            to="/documentation?folderId=recent"
            onClick={onFolderSelect}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-all hover:bg-muted hover:text-foreground",
              isRecent && "dyad-active-link"
            )}
          >
            <Clock className="h-4 w-4 shrink-0" />
            Recentes
          </Link>
          
          <Link
            to="/documentation?folderId=trash"
            onClick={onFolderSelect}
            onDragOver={handleDragOverTrash}
            onDragLeave={handleDragLeaveTrash}
            onDrop={handleDropTrash}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-all hover:bg-muted hover:text-foreground",
              isTrash && "dyad-active-link",
              isTrashDragOver && "bg-destructive/20 border border-destructive"
            )}
          >
            <Trash2 className="h-4 w-4 shrink-0" />
            Lixeira
          </Link>
          
          <div className="h-px bg-border my-2" />

          {/* Árvore de Pastas */}
          <div className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase">
            Pastas
          </div>
          
          {/* Opção Raiz (Meus Documentos) */}
          {!onFolderClick && (
              <Link
                  to="/documentation"
                  onClick={onFolderSelect}
                  className={cn(
                      "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-all hover:bg-muted hover:text-foreground",
                      isRoot && !isRecent && !isTrash && "dyad-active-link"
                  )}
              >
                  <FileIcon item={{ type: 'folder', id: 'root_virtual', name: 'Raiz' } as DocItem} className="h-4 w-4 shrink-0" />
                  Meus Documentos
              </Link>
          )}
          
          {/* Renderiza a árvore de pastas */}
          {rootItems.filter(item => item.id !== 'root_virtual').map(item => (
            <Node
              key={item.id}
              item={item}
              childrenMap={childrenMap}
              level={0}
              currentFolderId={activeFolderId}
              openFolders={openFolders}
              setOpenFolders={setOpenFolders}
              onFolderSelect={onFolderSelect}
              onFolderClick={onFolderClick}
              selectedFolderId={selectedFolderId}
            />
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}