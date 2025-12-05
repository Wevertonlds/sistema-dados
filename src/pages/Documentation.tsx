import React, { useState, useRef } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { useDocumentation } from "@/contexts/DocumentationContext";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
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
import { FolderPlus, Upload, Menu, Download } from "lucide-react";
import { CreateFolderModal } from "@/components/CreateFolderModal";
import { ManageAccessModal } from "@/components/ManageAccessModal";
import { MoveItemModal } from "@/components/MoveItemModal"; 
import { ShareLinkModal } from "@/components/ShareLinkModal"; // NOVO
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
} from "@/components/ui/alert-dialog";
import { DocumentationItemRow } from "@/components/DocumentationItemRow"; 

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
  const { getAccessibleItemsForUserInFolder, getFolderPath, renameItem, canUserPerformAction, uploadFile, moveItem, getItem, deleteItem } = useDocumentation();
  const { user, allUsers } = useAuth();
  const isMobile = useIsMobile();
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isCreateFolderModalOpen, setCreateFolderModalOpen] = useState(false);
  const [isManageAccessModalOpen, setIsManageAccessModalOpen] = useState(false);
  const [isMoveItemModalOpen, setIsMoveItemModalOpen] = useState(false); 
  const [isShareLinkModalOpen, setIsShareLinkModalOpen] = useState(false); // NOVO
  const [isFolderSheetOpen, setIsFolderSheetOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<DocItem | null>(null);
  const [isRenaming, setIsRenaming] = useState<DocItem | null>(null);
  const [newName, setNewName] = useState("");
  const [isDragOverFolder, setIsDragOverFolder] = useState(false); 
  
  // Estado para gerenciar a substituição de arquivos
  const [duplicateFile, setDuplicateFile] = useState<{ file: File, existingItem: DocItem } | null>(null);

  const currentFolderId = searchParams.get("folderId") || null;

  // --- Permissões do Usuário (Módulo Geral) ---
  const userPermissions = user?.approvedModules.documentation || [];
  const isFullAccess = userPermissions.includes('FULL');
  const canViewModule = userPermissions.includes('VIEW') || isFullAccess;
  const canInsertModule = userPermissions.includes('INSERT') || isFullAccess;
  const canUploadModule = userPermissions.includes('UPLOAD') || isFullAccess;
  // -----------------------------

  const items = canViewModule ? getAccessibleItemsForUserInFolder(currentFolderId) : [];
  const folderPath = canViewModule ? getFolderPath(currentFolderId) : [];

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
  
  const handleOpenShareLinkModal = (item: DocItem) => { // NOVO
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
    const extension = getFileExtension(file.name);
    
    if (existingItem) {
        // Se for substituição, excluímos o antigo e fazemos o upload do novo
        sonnerToast.info(`Substituindo arquivo: ${existingItem.name}`);
        // @ts-ignore - deleteItem retorna Promise<void>
        await deleteItem(existingItem.id); 
    }
    
    uploadFile({
      name: file.name,
      size: file.size,
      fileType: extension,
    }, currentFolderId);
    
    // Limpa o estado de duplicidade
    setDuplicateFile(null);
    
    // Limpa o input para permitir o upload do mesmo arquivo novamente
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
      // Arquivo duplicado encontrado, abre o modal de confirmação
      setDuplicateFile({ file, existingItem });
    } else {
      // Arquivo novo, faz o upload diretamente
      performUpload(file);
    }
  };
  
  const handleDownload = (item: DocItem) => {
    if (item.type !== 'file' || !canUserPerformAction(item, 'DOWNLOAD')) return;

    // Simula o conteúdo do arquivo (apenas texto para demonstração)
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
    
    sonnerToast.info(`Download iniciado para: ${item.name}`);
  };

  const handleDropOnCurrentFolder = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOverFolder(false);
    
    const draggedItemId = e.dataTransfer.getData("itemId");
    if (!draggedItemId) return;

    const draggedItem = getItem(draggedItemId);
    if (!draggedItem) return;
    
    // 1. Verificar permissão de EDIT na origem
    if (!canUserPerformAction(draggedItem, 'EDIT')) {
        sonnerToast.error("Acesso Negado", { description: `Você não tem permissão para mover o item "${draggedItem.name}".` });
        return;
    }

    // 2. Verificar permissão de INSERT na pasta de destino (pasta atual)
    const currentFolder = currentFolderId ? getItem(currentFolderId) : null;
    
    if (currentFolder) {
        if (!canUserPerformAction(currentFolder, 'INSERT')) {
            sonnerToast.error("Acesso Negado", { description: `Você não tem permissão para inserir itens na pasta "${currentFolder.name}".` });
            return;
        }
    } else if (currentFolderId === null && !canInsertModule) {
        // Se for a raiz (currentFolderId === null), a permissão é verificada pelo módulo geral (canInsertModule)
        sonnerToast.error("Acesso Negado", { description: "Você não tem permissão para inserir itens na raiz da documentação." });
        return;
    }
    
    // 3. Executa a movimentação
    const movedItem = moveItem(draggedItemId, currentFolderId);
    
    if (movedItem) {
        const targetName = currentFolder?.name || "a raiz";
        sonnerToast.success(`Item "${movedItem.name}" movido para ${targetName} com sucesso.`);
    }
  };

  const currentFolderForTitle = folderPath.length > 0 ? folderPath[folderPath.length - 1] : null;

  if (!canViewModule) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted p-4">
        <div className="text-center">
          <h1 className="mb-4 text-2xl font-bold">Acesso Negado</h1>
          <p className="mb-4 text-muted-foreground">
            Você não tem permissão para visualizar o módulo de Documentação.
          </p>
          <Button asChild>
            <Link to="/dashboard">Voltar ao Dashboard</Link>
          </Button>
        </div>
      </div>
    );
  }

  const renderContent = () => (
    <Card className="h-full border-0 shadow-none rounded-none">
      <CardHeader>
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
      </CardHeader>
      <CardContent>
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
                    onOpenShareLinkModal={handleOpenShareLinkModal} // NOVO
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
      </CardContent>
    </Card>
  );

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
                  <FolderTree onFolderSelect={() => setIsFolderSheetOpen(false)} />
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
        </div>
      </div>

      {isMobile ? (
        <div className="flex-1">
          {renderContent()}
        </div>
      ) : (
        <ResizablePanelGroup direction="horizontal" className="rounded-lg border flex-1">
          <ResizablePanel defaultSize={25} minSize={20} className="bg-muted/40">
            <FolderTree />
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel defaultSize={75}>
            {renderContent()}
          </ResizablePanel>
        </ResizablePanelGroup>
      )}

      <CreateFolderModal
        open={isCreateFolderModalOpen}
        onClose={() => setCreateFolderModalOpen(false)}
        parentId={currentFolderId}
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
      
      {/* NOVO MODAL */}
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