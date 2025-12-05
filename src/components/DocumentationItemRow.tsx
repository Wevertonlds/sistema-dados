import React, { useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { TableCell, TableRow } from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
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
import { MoreVertical, Trash2, Edit, Share2, Download, ArrowRight, Link } from "lucide-react";
import { FileIcon } from "./FileIcon";
import { DocItem } from "@/types/documentation";
import { useDocumentation } from "@/contexts/DocumentationContext";
import { useAuth } from "@/contexts/AuthContext";
import { Input } from "@/components/ui/input";
import { toast as sonnerToast } from "sonner";
import { cn } from "@/lib/utils";

interface DocumentationItemRowProps {
  item: DocItem;
  findOwnerName: (ownerId: string) => string;
  formatBytes: (bytes: number, decimals?: number) => string;
  isRenaming: DocItem | null;
  newName: string;
  setNewName: (name: string) => void;
  setIsRenaming: (item: DocItem | null) => void;
  handleRenameSubmit: (itemId: string) => void;
  handleOpenAccessModal: (item: DocItem) => void;
  handleDownload: (item: DocItem) => void;
  onOpenMoveModal: (item: DocItem) => void; 
  onOpenShareLinkModal: (item: DocItem) => void; // NOVO
}

export function DocumentationItemRow({
  item,
  findOwnerName,
  formatBytes,
  isRenaming,
  newName,
  setNewName,
  setIsRenaming,
  handleRenameSubmit,
  handleOpenAccessModal,
  handleDownload,
  onOpenMoveModal,
  onOpenShareLinkModal, // NOVO
}: DocumentationItemRowProps) {
  const { user } = useAuth();
  const { deleteItem, canUserPerformAction, moveItem, getItem } = useDocumentation();
  const [isDragOver, setIsDragOver] = useState(false);

  // Permissões baseadas no ACL do item OU permissão de módulo (se não houver ACL)
  const canEditItem = canUserPerformAction(item, 'EDIT');
  const canDeleteItem = canUserPerformAction(item, 'DELETE');
  const canDownloadItem = item.type === 'file' && canUserPerformAction(item, 'DOWNLOAD');
  const canShareItem = user?.id === item.ownerId;
  
  // Permissão para mover (requer EDIT na origem)
  const canMoveItem = canUserPerformAction(item, 'EDIT');
  
  // Permissão para Compartilhar Link: Proprietário ou CEO (que tem FULL)
  const canShareLink = user?.id === item.ownerId || user?.position === 'CEO';

  // --- Drag and Drop Handlers ---

  const handleDragStart = (e: React.DragEvent<HTMLTableRowElement>) => {
    if (!canMoveItem) {
        e.preventDefault();
        sonnerToast.error("Acesso Negado", { description: `Você não tem permissão para mover o item "${item.name}".` });
        return;
    }
    e.dataTransfer.setData("itemId", item.id);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent<HTMLTableRowElement>) => {
    if (item.type === 'folder') {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        setIsDragOver(true);
    }
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLTableRowElement>) => {
    e.preventDefault();
    setIsDragOver(false);

    const draggedItemId = e.dataTransfer.getData("itemId");
    const targetFolderId = item.id;

    if (!draggedItemId || draggedItemId === targetFolderId) return;

    const draggedItem = getItem(draggedItemId);
    if (!draggedItem) return;

    // 1. Verificar se o destino é uma pasta
    if (item.type !== 'folder') {
        sonnerToast.error("Erro", { description: "Você só pode soltar itens em pastas." });
        return;
    }
    
    // 2. Verificar permissão de INSERT na pasta de destino
    if (!canUserPerformAction(item, 'INSERT')) {
        sonnerToast.error("Acesso Negado", { description: `Você não tem permissão para inserir itens na pasta "${item.name}".` });
        return;
    }
    
    // 3. Verificar se a pasta não está sendo movida para dentro de si mesma ou de seus filhos
    if (draggedItem.type === 'folder' && draggedItem.id === targetFolderId) {
        sonnerToast.error("Erro", { description: "Não é possível mover uma pasta para dentro de si mesma." });
        return;
    }
    
    // 4. Executa a movimentação
    const movedItem = moveItem(draggedItemId, targetFolderId);
    
    if (movedItem) {
        sonnerToast.success(`Item "${movedItem.name}" movido para "${item.name}" com sucesso.`);
    }
  };

  // --- Renderização ---

  const handleStartRename = () => {
    if (!canEditItem) return;
    setIsRenaming(item);
    setNewName(item.name);
  };

  return (
    <TableRow
      key={item.id}
      draggable={canMoveItem}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        "group transition-colors",
        item.type === 'folder' && isDragOver && "bg-primary/10 border-primary border-2"
      )}
    >
      <TableCell className="font-medium">
        <div className="flex items-center gap-3">
          <FileIcon item={item} />
          {isRenaming?.id === item.id ? (
            <form onSubmit={(e) => { e.preventDefault(); handleRenameSubmit(item.id); }} className="flex items-center gap-2">
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onBlur={() => handleRenameSubmit(item.id)}
                autoFocus
                className="h-8 w-40"
              />
            </form>
          ) : item.type === 'folder' ? (
            <RouterLink to={`/documentation?folderId=${item.id}`} className="hover:underline">
              {item.name}
            </RouterLink>
          ) : (
            <span>
              {item.name}
            </span>
          )}
        </div>
      </TableCell>
      <TableCell className="hidden sm:table-cell">{findOwnerName(item.lastModifiedBy)}</TableCell>
      <TableCell className="hidden lg:table-cell">{format(new Date(item.updatedAt), "dd/MM/yyyy HH:mm")}</TableCell>
      <TableCell className="hidden sm:table-cell">{item.type === 'file' ? formatBytes(item.size || 0) : '--'}</TableCell>
      <TableCell>
        {(canEditItem || canDeleteItem || canShareItem || canDownloadItem || canShareLink) && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              {canDownloadItem && (
                  <DropdownMenuItem onClick={() => handleDownload(item)}>
                      <Download className="w-4 h-4 mr-2" /> Baixar
                  </DropdownMenuItem>
              )}
              {canMoveItem && (
                  <DropdownMenuItem onClick={() => onOpenMoveModal(item)}>
                      <ArrowRight className="w-4 h-4 mr-2" /> Mover
                  </DropdownMenuItem>
              )}
              
              {/* NOVO: Compartilhar Link (Visível se for Proprietário ou CEO) */}
              {canShareLink && (
                  <DropdownMenuItem onClick={() => onOpenShareLinkModal(item)}>
                      <Link className="w-4 h-4 mr-2" /> Compartilhar Link
                  </DropdownMenuItem>
              )}
              
              {canShareItem && (
                  <DropdownMenuItem onClick={() => handleOpenAccessModal(item)}>
                      <Share2 className="w-4 h-4 mr-2" /> Gerenciar Acesso
                  </DropdownMenuItem>
              )}
              {canEditItem && (
                  <DropdownMenuItem onClick={handleStartRename}>
                      <Edit className="w-4 h-4 mr-2" /> Renomear
                  </DropdownMenuItem>
              )}
              {canDeleteItem && (
                  <AlertDialog>
                      <AlertDialogTrigger asChild>
                          <DropdownMenuItem 
                              onSelect={(e) => e.preventDefault()}
                              className="text-destructive focus:bg-destructive/10"
                          >
                              <Trash2 className="w-4 h-4 mr-2" /> Excluir
                          </DropdownMenuItem>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                          <AlertDialogHeader>
                              <AlertDialogTitle>Tem certeza que deseja excluir?</AlertDialogTitle>
                              <AlertDialogDescription>
                                  Esta ação é irreversível. O item "{item.name}" e todo o seu conteúdo (se for uma pasta) serão permanentemente removidos.
                              </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction onClick={() => deleteItem(item.id)}>
                                  Sim, Excluir
                              </AlertDialogAction>
                          </AlertDialogFooter>
                      </AlertDialogContent>
                  </AlertDialog>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </TableCell>
    </TableRow>
  );
}