import React, { useState, useRef, useEffect, useMemo } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { useDocumentation } from "@/contexts/DocumentationContext";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,
} from "@/components/ui/resizable";
import { FolderPlus, Upload, Menu, Download, Clock, Trash2, RotateCcw, CheckSquare } from "lucide-react";
import { CreateFolderModal } from "@/components/CreateFolderModal";
import { ManageAccessModal } from "@/components/ManageAccessModal";
import { MoveItemModal } from "@/components/MoveItemModal"; 
import { ShareLinkModal } from "@/components/ShareLinkModal";
import { DocItem } from "@/types/documentation";
import { FolderTree } from "@/components/FolderTree";
import { useIsMobile } from "@/hooks/use-mobile";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { getFileExtension, cn } from "@/lib/utils";
import { toast as sonnerToast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger, // IMPORTAÇÃO FALTANTE
} from "@/components/ui/alert-dialog";
import { DocumentationItemRow } from "@/components/DocumentationItemRow"; 
import { format } from "date-fns";
import { Checkbox } from "@/components/ui/checkbox"; // Importando Checkbox
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"; // IMPORTAÇÕES FALTANTES

function formatBytes(bytes: number, decimals = 2) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

export default function Documentation() {
  const [searchParams] = useSearchParams();
  const { getAccessibleItemsForUserInFolder, getFolderPath, renameItem, canUserPerformAction, uploadFile, moveItem, getItem, deleteItem, getRecentItems, getTrashItems, trackAccess } = useDocumentation();
  const { user, allUsers } = useAuth();
  const isMobile = useIsMobile();
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isCreateFolderModalOpen, setCreateFolderModalOpen] = useState(false);
  const [isManageAccessModalOpen, setIsManageAccessModalOpen] = useState(false);
  const [isMoveItemModalOpen, setIsMoveItemModalOpen] = useState(false); 
  const [isShareLinkModalOpen, setIsShareLinkModalOpen] = useState(false);
  const [isFolderSheetOpen, setIsFolderSheetOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<DocItem | null>(null);
  const [isRenaming, setIsRenaming] = useState<DocItem | null>(null);
  const [newName, setNewName] = useState("");
  const [isDragOverFolder, setIsDragOverFolder] = useState(false); 
  const [duplicateFile, setDuplicateFile] = useState<{ file: File, existingItem: DocItem } | null>(null);
  
  // NOVO ESTADO: Seleção Múltpla
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set());

  const currentFolderId = searchParams.get("folderId") || null;
  
  const isRecentView = currentFolderId === 'recent';
  const isTrashView = currentFolderId === 'trash';

  // --- Permissões do Usuário (Módulo Geral) ---
  const userPermissions = user?.approvedModules.documentation || [];
  const isFullAccess = userPermissions.includes('FULL');
  const canViewModule = userPermissions.includes('VIEW') || isFullAccess;
  const canInsertModule = userPermissions.includes('INSERT') || isFullAccess;
  const canUploadModule = userPermissions.includes('UPLOAD') || isFullAccess;
  // -----------------------------

  const items = useMemo(() => {
      if (!canViewModule) return [];
      if (isRecentView) return getRecentItems();
      if (isTrashView) return getTrashItems();
      return getAccessibleItemsForUserInFolder(currentFolderId);
  }, [canViewModule, isRecentView, isTrashView, getRecentItems, getTrashItems, getAccessibleItemsForUserInFolder, currentFolderId]);
  
  const folderPath = canViewModule && !isRecentView && !isTrashView ? getFolderPath(currentFolderId) : [];

  const findOwnerName = (ownerId: string) => {
    return allUsers.find(u => u.id === ownerId)?.fullName || "Desconhecido";
  };

  const handleOpenAccessModal = (item: DocItem) => {
    setSelectedItem(item);
    setIsManageAccessModalOpen(true);
  };
  
  const handleOpenMoveModal = (item: DocItem) => {
    setSelectedItem(item);
    setIsMoveItemModalOpen(true);
  };
  
  const handleOpenShareLinkModal = (item: DocItem) => {
    setSelectedItem(item);
    setIsShareLinkModalOpen(true);
  };
  
  const handleRenameSubmit = (itemId: string) => {
    if (newName.trim() && newName !== isRenaming?.name) {
      renameItem(itemId, newName.trim());
    }
    setIsRenaming(null);
    setNewName("");
  };
  
  const performUpload = async (file: File, existingItem?: DocItem) => {
    
    if (existingItem) {
        // Se for substituição, o contexto cuida do hard delete do registro antigo
        await uploadFile(file, currentFolderId, existingItem);
    } else {
        await uploadFile(file, currentFolderId);
    }
    
    setDuplicateFile(null);
    
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!canUploadModule) {
      sonnerToast.error("Acesso Negado", { description: "Você não tem permissão para carregar arquivos." });
      return;
    }
    
    const existingItem = items.find(item => item.name === file.name && item.type === 'file');
    
    if (existingItem) {
      setDuplicateFile({ file, existingItem });
    } else {
      performUpload(file);
    }
  };
  
  const handleDownload = async (item: DocItem) => {
    if (item.type !== 'file' || !canUserPerformAction(item, 'DOWNLOAD')) return;
    
    // 1. Rastreia o acesso
    await trackAccess(item.id);
    
    // 2. Usa o storagePath (que agora é o Base64) para download
    if (item.storagePath) {
        const base64Data = item.storagePath;
        
        // Função para converter Base64 para Blob
        const base64ToBlob = (base64: string, mimeType: string) => {
            const parts = base64.split(';base64,');
            const contentType = parts[0].split(':')[1] || mimeType;
            const raw = window.atob(parts[1]);
            const rawLength = raw.length;
            const uInt8Array = new Uint8Array(rawLength);
            
            for (let i = 0; i < rawLength; ++i) {
                uInt8Array[i] = raw.charCodeAt(i);
            }
            return new Blob([uInt8Array], { type: contentType });
        };
        
        try {
            const mimeType = `application/${item.fileType || 'octet-stream'}`;
            const blob = base64ToBlob(base64Data, mimeType);
            const url = URL.createObjectURL(blob);
            
            const a = document.createElement('a');
            a.href = url;
            a.download = item.name;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            sonnerToast.info(`Download iniciado para: ${item.name}`);
            return;
        } catch (e) {
            console.error("Erro ao converter Base64 para Blob:", e);
            sonnerToast.error("Erro no download", { description: "Não foi possível processar o arquivo." });
        }
    }

    // Fallback para download simulado (se não houver storagePath ou falha)
    const content = `Este é um arquivo simulado: ${item.name}\nTipo: ${item.fileType}\nTamanho: ${formatBytes(item.size || 0)}\nProprietário: ${findOwnerName(item.ownerId)}`;
    
    const blob = new Blob([content], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = item.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    sonnerToast.info(`Download simulado iniciado para: ${item.name}`);
  };

  const handleDropOnCurrentFolder = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOverFolder(false);
    
    const draggedItemId = e.dataTransfer.getData("itemId");
    if (!draggedItemId) return;

    const draggedItem = getItem(draggedItemId);
    if (!draggedItem) return;
    
    if (!canUserPerformAction(draggedItem, 'EDIT')) {
        sonnerToast.error("Acesso Negado", { description: `Você não tem permissão para mover o item "${draggedItem.name}".` });
        return;
    }

    const currentFolder = currentFolderId ? getItem(currentFolderId) : null;
    
    if (currentFolder) {
        if (!canUserPerformAction(currentFolder, 'INSERT')) {
            sonnerToast.error("Acesso Negado", { description: `Você não tem permissão para inserir itens na pasta "${currentFolder.name}".` });
            return;
        }
    } else if (currentFolderId === null && !canInsertModule) {
        sonnerToast.error("Acesso Negado", { description: "Você não tem permissão para inserir itens na raiz da documentação." });
        return;
    }
    
    const movedItem = moveItem(draggedItemId, currentFolderId);
    
    if (movedItem) {
        const targetName = currentFolder?.name || "a raiz";
        sonnerToast.success(`Item "${movedItem.name}" movido para ${targetName} com sucesso.`);
    }
  };
  
  const handleTrashDrop = (itemId: string) => {
      const item = getItem(itemId);
      if (item && canUserPerformAction(item, 'DELETE')) {
          deleteItem(itemId, false); // Soft delete
      }
  };
  
  // --- Seleção Múltpla Handlers ---
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const allIds = new Set(items.map(item => item.id));
      setSelectedItemIds(allIds);
    } else {
      setSelectedItemIds(new Set());
    }
  };

  const handleSelectItem = (itemId: string, checked: boolean) => {
    setSelectedItemIds(prev => {
      const newSet = new Set(prev);
      if (checked) {
        newSet.add(itemId);
      } else {
        newSet.delete(itemId);
      }
      return newSet;
    });
  };
  
  const selectedItems = useMemo(() => {
      return items.filter(item => selectedItemIds.has(item.id));
  }, [items, selectedItemIds]);
  
  const handleBulkRestore = () => {
      const idsToRestore = Array.from(selectedItemIds);
      restoreItem(idsToRestore);
      setSelectedItemIds(new Set());
  };
  
  const handleBulkDeletePermanently = () => {
      const idsToDelete = Array.from(selectedItemIds);
      deleteItem(idsToDelete, true);
      setSelectedItemIds(new Set());
  };
  // ---------------------------------
  
  const renderBreadcrumb = () => {
      if (isRecentView) {
          return <CardTitle className="mt-2 flex items-center gap-2"><Clock className="w-5 h-5" /> Recentes</CardTitle>;
      }
      if (isTrashView) {
          return <CardTitle className="mt-2 flex items-center gap-2"><Trash2 className="w-5 h-5" /> Lixeira</CardTitle>;
      }
      
      const currentFolderForTitle = folderPath.length > 0 ? folderPath[folderPath.length - 1] : null;
      
      return (
        <>
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link to="/documentation">Início</Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                {folderPath.map((folder, index) => (
                  <React.Fragment key={folder.id}>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      {index === folderPath.length - 1 ? (
                        <BreadcrumbPage>{folder.name}</BreadcrumbPage>
                      ) : (
                        <BreadcrumbLink asChild>
                          <Link to={`/documentation?folderId=${folder.id}`}>{folder.name}</Link>
                        </BreadcrumbLink>
                      )}
                    </BreadcrumbItem>
                  </React.Fragment>
                ))}
              </BreadcrumbList>
            </Breadcrumb>
            <CardTitle className="mt-2">{currentFolderForTitle?.name || "Meus Documentos"}</CardTitle>
        </>
      );
  };
  
  const renderTrashContent = () => (
      <div className="space-y-4">
          {selectedItemIds.size > 0 && (
              <div className="flex items-center justify-between p-3 border rounded-md bg-accent/50">
                  <p className="text-sm font-medium">
                      {selectedItemIds.size} item(s) selecionado(s)
                  </p>
                  <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={handleBulkRestore} className="gap-2">
                          <RotateCcw className="w-4 h-4" /> Restaurar
                      </Button>
                      <AlertDialog>
                          <AlertDialogTrigger asChild>
                              <Button variant="destructive" size="sm" className="gap-2">
                                  <Trash2 className="w-4 h-4" /> Excluir Definitivamente
                              </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                              <AlertDialogHeader>
                                  <AlertDialogTitle>Excluir {selectedItemIds.size} Itens Definitivamente?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                      Esta ação é irreversível e excluirá permanentemente os itens selecionados.
                                  </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                  <AlertDialogAction onClick={handleBulkDeletePermanently}>
                                      Sim, Excluir Permanentemente
                                  </AlertDialogAction>
                              </AlertDialogFooter>
                          </AlertDialogContent>
                      </AlertDialog>
                  </div>
              </div>
          )}
          <div className="rounded-md border">
              <Table>
                  <TableHeader>
                      <TableRow>
                          <TableHead className="w-[40px]">
                              <Checkbox
                                  checked={selectedItemIds.size === items.length && items.length > 0}
                                  onCheckedChange={(checked) => handleSelectAll(checked as boolean)}
                                  disabled={items.length === 0}
                              />
                          </TableHead>
                          <TableHead>Nome</TableHead>
                          <TableHead className="hidden sm:table-cell">Proprietário</TableHead>
                          <TableHead className="hidden lg:table-cell">Excluído em</TableHead>
                          <TableHead className="hidden sm:table-cell">Tamanho</TableHead>
                          <TableHead className="w-[50px]"></TableHead>
                      </TableRow>
                  </TableHeader>
                  <TableBody>
                      {items.map(item => (
                          <DocumentationItemRow
                              key={item.id}
                              item={item}
                              findOwnerName={findOwnerName}
                              formatBytes={formatBytes}
                              isRenaming={isRenaming}
                              newName={newName}
                              setNewName={setNewName}
                              setIsRenaming={setIsRenaming}
                              handleRenameSubmit={handleRenameSubmit}
                              handleOpenAccessModal={handleOpenAccessModal}
                              handleDownload={handleDownload}
                              onOpenMoveModal={handleOpenMoveModal}
                              onOpenShareLinkModal={handleOpenShareLinkModal}
                              isTrashView={true}
                              isSelected={selectedItemIds.has(item.id)}
                              onSelectChange={handleSelectItem}
                          />
                      ))}
                      {items.length === 0 && (
                          <TableRow>
                              <TableCell colSpan={6} className="h-24 text-center">
                                  A lixeira está vazia.
                              </TableCell>
                          </TableRow>
                      )}
                  </TableBody>
              </Table>
          </div>
      </div>
  );
  
  const renderRecentContent = () => (
      <div className="rounded-md border">
          <Table>
              <TableHeader>
                  <TableRow>
                      <TableHead>Nome</TableHead>
                      <TableHead className="hidden sm:table-cell">Tipo</TableHead>
                      <TableHead className="hidden lg:table-cell">Último Acesso</TableHead>
                      <TableHead className="hidden sm:table-cell">Tamanho</TableHead>
                      <TableHead className="w-[50px]"></TableHead>
                  </TableRow>
              </TableHeader>
              <TableBody>
                  {items.map(item => (
                      <TableRow key={item.id}>
                          <TableCell className="font-medium">
                              <div className="flex items-center gap-3">
                                  <FileIcon item={item} />
                                  <Link to={`/documentation?folderId=${item.parentId || ''}`} className="hover:underline">
                                      {item.name}
                                  </Link>
                              </div>
                          </TableCell>
                          <TableCell className="hidden sm:table-cell">{item.type === 'folder' ? 'Pasta' : item.fileType?.toUpperCase() || 'Arquivo'}</TableCell>
                          <TableCell className="hidden lg:table-cell">{item.lastAccessedAt ? format(new Date(item.lastAccessedAt), "dd/MM/yyyy HH:mm") : '--'}</TableCell>
                          <TableCell className="hidden sm:table-cell">{item.type === 'file' ? formatBytes(item.size || 0) : '--'}</TableCell>
                          <TableCell>
                              <Button variant="ghost" size="icon" asChild>
                                  <Link to={`/documentation?folderId=${item.parentId || ''}`}>
                                      <RotateCcw className="w-4 h-4" />
                                  </Link>
                              </Button>
                          </TableCell>
                      </TableRow>
                  ))}
                  {items.length === 0 && (
                      <TableRow>
                          <TableCell colSpan={5} className="h-24 text-center">
                              Nenhum item acessado recentemente.
                          </TableCell>
                      </TableRow>
                  )}
              </TableBody>
          </Table>
      </div>
  );

  const renderFolderContent = () => (
    <div 
        className={cn(
            "rounded-md border",
            isDragOverFolder && "border-4 border-dashed border-primary/50 bg-primary/5"
        )}
        onDragOver={(e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = "move";
            setIsDragOverFolder(true);
        }}
        onDragLeave={() => setIsDragOverFolder(false)}
        onDrop={handleDropOnCurrentFolder}
    >
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nome</TableHead>
            <TableHead className="hidden sm:table-cell">Modificado por</TableHead>
            <TableHead className="hidden lg:table-cell">Modificado em</TableHead>
            <TableHead className="hidden sm:table-cell">Tamanho</TableHead>
            <TableHead className="w-[50px]"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map(item => (
            <DocumentationItemRow
                key={item.id}
                item={item}
                findOwnerName={findOwnerName}
                formatBytes={formatBytes}
                isRenaming={isRenaming}
                newName={newName}
                setNewName={setNewName}
                setIsRenaming={setIsRenaming}
                handleRenameSubmit={handleRenameSubmit}
                handleOpenAccessModal={handleOpenAccessModal}
                handleDownload={handleDownload}
                onOpenMoveModal={handleOpenMoveModal}
                onOpenShareLinkModal={handleOpenShareLinkModal}
                isTrashView={false}
                isSelected={false} // Não usamos seleção na visualização normal por enquanto
                onSelectChange={() => {}}
            />
          ))}
          {items.length === 0 && (
              <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">
                      Esta pasta está vazia.
                  </TableCell>
              </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );

  const renderMainContent = () => {
      if (isTrashView) return renderTrashContent();
      if (isRecentView) return renderRecentContent();
      return renderFolderContent();
  };

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          {isMobile && (
            <Sheet open={isFolderSheetOpen} onOpenChange={setIsFolderSheetOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon">
                  <Menu className="w-4 h-4" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="p-0 w-64 sm:w-72">
                <div className="h-full pt-10">
                  <FolderTree onFolderSelect={() => setIsFolderSheetOpen(false)} onTrashDrop={handleTrashDrop} />
                </div>
              </SheetContent>
            </Sheet>
          )}
          <div>
            <h1 className="text-2xl font-bold">Documentação</h1>
            <p className="text-muted-foreground">Gerencie seus arquivos e pastas.</p>
          </div>
        </div>
        <div className="flex gap-2">
          {!isTrashView && !isRecentView && (
            <>
              {(canInsertModule) && (
                <Button variant="outline" onClick={() => setCreateFolderModalOpen(true)} size={isMobile ? "icon" : "default"}>
                  <FolderPlus className="w-4 h-4" />
                  {!isMobile && <span className="ml-2">Nova Pasta</span>}
                </Button>
              )}
              {(canUploadModule) && (
                <>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <Button onClick={() => fileInputRef.current?.click()} size={isMobile ? "icon" : "default"}>
                    <Upload className="w-4 h-4" />
                    {!isMobile && <span className="ml-2">Carregar Arquivo</span>}
                  </Button>
                </>
              )}
            </>
          )}
          {isTrashView && items.length > 0 && (
              <AlertDialog>
                  <AlertDialogTrigger asChild>
                      <Button variant="destructive" size={isMobile ? "icon" : "default"}>
                          <Trash2 className="w-4 h-4" />
                          {!isMobile && <span className="ml-2">Esvaziar Lixeira</span>}
                      </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                      <AlertDialogHeader>
                          <AlertDialogTitle>Esvaziar Lixeira?</AlertDialogTitle>
                          <AlertDialogDescription>
                              Esta ação excluirá permanentemente todos os {items.length} itens na lixeira. Esta ação é irreversível.
                          </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction onClick={() => deleteItem(items.map(item => item.id), true)}>
                              Sim, Excluir Todos
                          </AlertDialogAction>
                      </AlertDialogFooter>
                  </AlertDialogContent>
              </AlertDialog>
          )}
        </div>
      </div>

      {isMobile ? (
        <div className="flex-1">
          <Card className="h-full border-0 shadow-none rounded-none">
            <CardHeader>
                {renderBreadcrumb()}
            </CardHeader>
            <CardContent>
                {renderMainContent()}
            </CardContent>
          </Card>
        </div>
      ) : (
        <ResizablePanelGroup direction="horizontal" className="rounded-lg border flex-1">
          <ResizablePanel defaultSize={25} minSize={20} className="bg-muted/40">
            <FolderTree onTrashDrop={handleTrashDrop} />
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel defaultSize={75}>
            <Card className="h-full border-0 shadow-none rounded-none">
              <CardHeader>
                {renderBreadcrumb()}
                <CardDescription>
                    {isTrashView && "Itens excluídos são mantidos por 30 dias antes da exclusão permanente."}
                    {isRecentView && "Seus 10 itens mais recentemente acessados."}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {renderMainContent()}
              </CardContent>
            </Card>
          </ResizablePanel>
        </ResizablePanelGroup>
      )}

      <CreateFolderModal
        open={isCreateFolderModalOpen}
        onClose={() => setCreateFolderModalOpen(false)}
        parentId={currentFolderId && !isRecentView && !isTrashView ? currentFolderId : null}
      />
      <ManageAccessModal
        item={selectedItem}
        open={isManageAccessModalOpen}
        onClose={() => setIsManageAccessModalOpen(false)}
      />
      <MoveItemModal
        item={selectedItem}
        open={isMoveItemModalOpen}
        onClose={() => setIsMoveItemModalOpen(false)}
      />
      
      <ShareLinkModal
        item={selectedItem}
        open={isShareLinkModalOpen}
        onClose={() => setIsShareLinkModalOpen(false)}
      />
      
      {/* Modal de Confirmação de Substituição de Arquivo */}
      <AlertDialog open={!!duplicateFile} onOpenChange={() => setDuplicateFile(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Arquivo Duplicado</AlertDialogTitle>
            <AlertDialogDescription>
              Já existe um arquivo chamado "{duplicateFile?.file.name}" nesta pasta. Deseja substituí-lo?
              <div className="mt-2 text-sm text-warning-foreground">
                A substituição removerá o arquivo existente e suas permissões de acesso.
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => {
                setDuplicateFile(null);
                if (fileInputRef.current) fileInputRef.current.value = "";
            }}>
                Cancelar
            </AlertDialogCancel>
            <AlertDialogAction onClick={() => performUpload(duplicateFile!.file, duplicateFile!.existingItem)}>
              Sim, Substituir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}