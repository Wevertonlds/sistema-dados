import React, { useState, useRef } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { useDocumentation } from "@/contexts/DocumentationContext";
import { useAuth } from "@/contexts/AuthContext";
import { format } from "date-fns";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,
} from "@/components/ui/resizable";
import { FolderPlus, Upload, MoreVertical, Trash2, Edit, Share2, Menu, Download } from "lucide-react";
import { FileIcon } from "@/components/FileIcon";
import { CreateFolderModal } from "@/components/CreateFolderModal";
import { ManageAccessModal } from "@/components/ManageAccessModal";
import { DocItem } from "@/types/documentation";
import { FolderTree } from "@/components/FolderTree";
import { useIsMobile } from "@/hooks/use-mobile";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { getFileExtension } from "@/lib/utils";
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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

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
  const { getAccessibleItemsForUserInFolder, getFolderPath, deleteItem, renameItem, canUserPerformAction, uploadFile } = useDocumentation();
  const { user, allUsers } = useAuth();
  const isMobile = useIsMobile();
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isCreateFolderModalOpen, setCreateFolderModalOpen] = useState(false);
  const [isManageAccessModalOpen, setIsManageAccessModalOpen] = useState(false);
  const [isFolderSheetOpen, setIsFolderSheetOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<DocItem | null>(null);
  const [isRenaming, setIsRenaming] = useState<DocItem | null>(null);
  const [newName, setNewName] = useState("");
  
  // Estado para gerenciar a substituição de arquivos
  const [duplicateFile, setDuplicateFile] = useState<{ file: File, existingItem: DocItem } | null>(null);

  const currentFolderId = searchParams.get("folderId") || null;

  // --- Permissões do Usuário (Módulo Geral) ---
  const userPermissions = user?.approvedModules.documentation || [];
  const isFullAccess = userPermissions.includes('FULL');
  const canViewModule = userPermissions.includes('VIEW') || isFullAccess;
  const canInsertModule = userPermissions.includes('INSERT') || isFullAccess;
  const canUploadModule = userPermissions.includes('UPLOAD') || isFullAccess;
  const canEditModule = userPermissions.includes('EDIT') || isFullAccess;
  const canDeleteModule = userPermissions.includes('DELETE') || isFullAccess;
  const canDownloadModule = userPermissions.includes('DOWNLOAD') || isFullAccess;
  // -----------------------------

  const items = canViewModule ? getAccessibleItemsForUserInFolder(currentFolderId) : [];
  const folderPath = canViewModule ? getFolderPath(currentFolderId) : [];

  const folders = items.filter(item => item.type === 'folder');
  const files = items.filter(item => item.type === 'file');

  const findOwnerName = (ownerId: string) => {
    return allUsers.find(u => u.id === ownerId)?.fullName || "Desconhecido";
  };

  const handleOpenAccessModal = (item: DocItem) => {
    setSelectedItem(item);
    setIsManageAccessModalOpen(true);
  };
  
  const handleStartRename = (item: DocItem) => {
    // Apenas permite renomear se tiver permissão de edição no item
    if (!canUserPerformAction(item, 'EDIT')) return;
    setIsRenaming(item);
    setNewName(item.name);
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
        await deleteItem(existingItem.id); // <--- AGUARDA A EXCLUSÃO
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
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead className="hidden sm:table-cell">Proprietário</TableHead>
                <TableHead className="hidden lg:table-cell">Modificado em</TableHead>
                <TableHead className="hidden sm:table-cell">Tamanho</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...folders, ...files].map(item => {
                
                // Permissões baseadas no ACL do item OU permissão de módulo (se não houver ACL)
                const canEditItem = canUserPerformAction(item, 'EDIT');
                const canDeleteItem = canUserPerformAction(item, 'DELETE');
                const canDownloadItem = item.type === 'file' && canUserPerformAction(item, 'DOWNLOAD');
                
                // Apenas o proprietário pode gerenciar o ACL (simplificação)
                const canShareItem = user?.id === item.ownerId; 

                return (
                  <TableRow key={item.id}>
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
                          <Link to={`/documentation?folderId=${item.id}`} className="hover:underline">
                            {item.name}
                          </Link>
                        ) : (
                          <span 
                            className={canDownloadItem ? "cursor-pointer hover:underline" : ""}
                            onClick={() => canDownloadItem && handleDownload(item)}
                          >
                            {item.name}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">{findOwnerName(item.ownerId)}</TableCell>
                    <TableCell className="hidden lg:table-cell">{format(new Date(item.updatedAt), "dd/MM/yyyy HH:mm")}</TableCell>
                    <TableCell className="hidden sm:table-cell">{item.type === 'file' ? formatBytes(item.size || 0) : '--'}</TableCell>
                    <TableCell>
                      {(canEditItem || canDeleteItem || canShareItem || canDownloadItem) && (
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
                            {canShareItem && (
                                <DropdownMenuItem onClick={() => handleOpenAccessModal(item)}>
                                    <Share2 className="w-4 h-4 mr-2" /> Gerenciar Acesso
                                </DropdownMenuItem>
                            )}
                            {canEditItem && (
                                <DropdownMenuItem onClick={() => handleStartRename(item)}>
                                    <Edit className="w-4 h-4 mr-2" /> Renomear
                                </DropdownMenuItem>
                            )}
                            {canDeleteItem && (
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <DropdownMenuItem 
                                            onSelect={(e) => e.preventDefault()} // Previne o fechamento do DropdownMenu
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
              })}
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
      
      {/* Modal de Confirmação de Substituição de Arquivo */}
      <AlertDialog open={!!duplicateFile} onOpenChange={() => setDuplicateFile(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Arquivo Duplicado</AlertDialogTitle>
            <AlertDialogDescription>
              Já existe um arquivo chamado "{duplicateFile?.file.name}" nesta pasta. Deseja substituí-lo?
              <div className="mt-2 text-sm text-warning-foreground"> {/* Alterado <p> para <div> */}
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