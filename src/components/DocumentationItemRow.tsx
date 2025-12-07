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
import { MoreVertical, Trash2, Edit, Share2, Download, ArrowRight, Link, RotateCcw } from "lucide-react";
import { FileIcon } from "./FileIcon";
import { DocItem } from "@/types/documentation";
import { useDocumentation } from "@/contexts/DocumentationContext";
import { useAuth } from "@/contexts/AuthContext";
import { Input } from "@/components/ui/input";
import { toast as sonnerToast } from "sonner";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";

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
  onOpenShareLinkModal: (item: DocItem) => void;
  isTrashView: boolean;
  isSelected: boolean; // NOVO
  onSelectChange: (itemId: string, checked: boolean) => void; // NOVO
  onRowClick?: () => void; // NOVO: Manipulador de clique na linha
}

const PERMISSION_LABELS: Record<PermissionLevel, string> = {
    VIEW: "Ler",
    INSERT: "Inserir",
    EDIT: "Editar",
    DELETE: "Excluir",
    UPLOAD: "Upload",
    DOWNLOAD: "Download",
    FULL: "Completo",
};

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
  onOpenShareLinkModal,
  isTrashView,
  isSelected,
  onSelectChange,
  onRowClick, // Recebendo o novo prop
}: DocumentationItemRowProps) {
  const { user } = useAuth();
  const { deleteItem, canUserPerformAction, moveItem, getItem, restoreItem } = useDocumentation();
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
  
  // Permissão para exclusão permanente (apenas CEO ou se o item já estiver na lixeira)
  const canDeletePermanently = user?.position === 'CEO' || isTrashView;

  // --- Drag and Drop Handlers ---

  const handleDragStart = (e: React.DragEvent<HTMLTableRowElement>) => {
    // Permite arrastar se puder mover E não estiver na lixeira
    if (!canMoveItem || isTrashView) { 
        e.preventDefault();
        if (!isTrashView) sonnerToast.error("Acesso Negado", { description: `Você não tem permissão para mover o item "${item.name}".` });
        return;
    }
    e.dataTransfer.setData("itemId", item.id);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent<HTMLTableRowElement>) => {
    // Só permite soltar se for uma pasta E não estiver na lixeira
    if (item.type === 'folder' && !isTrashView) {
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
  
  const handleMoveToTrash = () => {
      deleteItem(item.id, false); // Soft delete
  };
  
  const handleDeletePermanently = () => {
      deleteItem(item.id, true); // Hard delete
  };
  
  const handleRowClick = (e: React.MouseEvent) => {
      // Previne o clique se estiver renomeando ou se o clique for no menu de ações
      if (isRenaming || (e.target as HTMLElement).closest('button, a, input, .dropdown-menu')) {
          return;
      }
      
      if (item.type === 'folder') {
          // Se for pasta, permite a navegação padrão do RouterLink
          return;
      }
      
      if (item.type === 'file' && onRowClick) {
          e.preventDefault(); // Previne qualquer navegação padrão
          onRowClick();
      }
  };

  return (
    <TableRow
      key={item.id}
      draggable={canMoveItem && !isTrashView}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={handleRowClick} // Adicionando o manipulador de clique na linha
      className={cn(
        "group transition-colors",
        item.type === 'folder' && isDragOver && "bg-primary/10 border-primary border-2",
        item.type === 'file' && onRowClick && "cursor-pointer hover:bg-muted/50", // Adiciona cursor pointer para arquivos
        isTrashView && "opacity-70"
      )}
    >
      {isTrashView && (
          <TableCell>
              <Checkbox 
                  checked={isSelected} 
                  onCheckedChange={(checked) => onSelectChange(item.id, checked as boolean)} 
              />
          </TableCell>
      )}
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
          ) : item.type === 'folder' && !isTrashView ? (
            <RouterLink 
                to={`/documentation?folderId=${item.id}`} 
                className="hover:underline"
                // Previne que o clique na linha acione a navegação se for pasta
                onClick={(e) => e.stopPropagation()} 
            >
              {item.name}
            </RouterLink>
          ) : (
            <span>
              {item.name}
            </span>
          )}
        </div>
      </TableCell>
      <TableCell className="hidden sm:table-cell">{isTrashView ? findOwnerName(item.ownerId) : findOwnerName(item.lastModifiedBy)}</TableCell>
      <TableCell className="hidden lg:table-cell">{isTrashView ? format(new Date(item.deletedAt!), "dd/MM/yyyy HH:mm") : format(new Date(item.updatedAt), "dd/MM/yyyy HH:mm")}</TableCell>
      <TableCell className="hidden sm:table-cell">{item.type === 'file' ? formatBytes(item.size || 0) : '--'}</TableCell>
      <TableCell>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" onClick={(e) => e.stopPropagation()}>
              <MoreVertical className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            
            {isTrashView ? (
                // Opções na Lixeira
                <>
                    <DropdownMenuItem onClick={() => restoreItem(item.id)}>
                        <RotateCcw className="w-4 h-4 mr-2" /> Restaurar
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <DropdownMenuItem 
                                onSelect={(e) => e.preventDefault()}
                                className="text-destructive focus:bg-destructive/10"
                            >
                                <Trash2 className="w-4 h-4 mr-2" /> Excluir Definitivamente
                            </DropdownMenuItem>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Excluir Definitivamente?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    Esta ação é irreversível e excluirá permanentemente o item {item.name}.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction onClick={handleDeletePermanently}>
                                    Sim, Excluir
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </>
            ) : (
                // Opções na Navegação Normal
                <>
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
                        <>
                            <DropdownMenuSeparator />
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
                                        <AlertDialogTitle>Opções de Exclusão</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            Selecione como deseja excluir o item "{item.name}".
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter className="flex flex-col sm:flex-row sm:justify-between gap-2">
                                        <AlertDialogCancel className="w-full sm:w-auto">Cancelar</AlertDialogCancel>
                                        <div className="flex gap-2 w-full sm:w-auto">
                                            <Button variant="outline" onClick={handleMoveToTrash} className="flex-1">
                                                Mover para Lixeira
                                            </Button>
                                            {canDeletePermanently && (
                                                <AlertDialog>
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="destructive" className="flex-1">
                                                            Excluir Definitivamente
                                                        </Button>
                                                    </AlertDialogTrigger>
                                                    <AlertDialogContent>
                                                        <AlertDialogHeader>
                                                            <AlertDialogTitle>Excluir Definitivamente?</AlertDialogTitle>
                                                            <AlertDialogDescription>
                                                                Esta ação é irreversível e não passará pela lixeira.
                                                            </AlertDialogDescription>
                                                        </AlertDialogHeader>
                                                        <AlertDialogFooter>
                                                            <AlertDialogCancel>Voltar</AlertDialogCancel>
                                                            <AlertDialogAction onClick={handleDeletePermanently}>
                                                                Confirmar Exclusão
                                                            </AlertDialogAction>
                                                        </AlertDialogFooter>
                                                    </AlertDialogContent>
                                                </AlertDialog>
                                            )}
                                        </div>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </>
                    )}
                </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>
  );
}