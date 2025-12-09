import { useState, useMemo, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FolderTree } from "./FolderTree";
import { DocItem } from "@/types/documentation";
import { useDocumentation } from "@/contexts/DocumentationContext";
import { ArrowRight, Folder } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast as sonnerToast } from "sonner";

interface MoveItemModalProps {
  item: DocItem | null;
  open: boolean;
  onClose: () => void;
}

export function MoveItemModal({ item, open, onClose }: MoveItemModalProps) {
  const { moveItem, getItem, getFolderPath } = useDocumentation();
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);

  // Resetar o estado ao abrir o modal
  useEffect(() => {
    if (open && item) {
        setSelectedFolderId(item.parentId);
    }
  }, [open, item]);

  const currentPath = useMemo(() => {
    if (!item) return [];
    // Obtém o caminho da pasta selecionada (ou da raiz se null)
    // Se selectedFolderId for null, getFolderPath(null) retorna [].
    // Se selectedFolderId for um ID, retorna o caminho até ele.
    const path = getFolderPath(selectedFolderId);
    return path;
  }, [selectedFolderId, item, getFolderPath]);

  const handleMove = () => {
    if (!item) return;

    // Verifica se o destino é o mesmo que a origem
    if (selectedFolderId === item.parentId) {
        sonnerToast.info("O item já está nesta pasta.");
        onClose();
        return;
    }

    // A lógica de permissão e ciclo é verificada dentro de moveItem no contexto.
    const movedItem = moveItem(item.id, selectedFolderId);

    if (movedItem) {
        const targetName = currentPath.length > 0 ? currentPath[currentPath.length - 1].name : "a raiz";
        sonnerToast.success(`Item "${movedItem.name}" movido para "${targetName}" com sucesso.`);
        onClose();
    }
  };

  const handleFolderSelect = (folderId: string | null) => {
    if (!item) return;
    
    // Previne mover para dentro de si mesmo ou para um subdiretório
    if (folderId === item.id) {
        sonnerToast.error("Erro", { description: "Não é possível mover um item para dentro de si mesmo." });
        return;
    }
    
    // Verifica se o destino é um subdiretório do item (apenas se o item for pasta)
    if (item.type === 'folder' && folderId) {
        let current = getItem(folderId);
        while (current) {
            if (current.id === item.id) {
                sonnerToast.error("Erro", { description: "Não é possível mover uma pasta para dentro de seus subdiretórios." });
                return;
            }
            current = getItem(current.parentId || '');
        }
    }
    
    setSelectedFolderId(folderId);
  };
  
  if (!item) return null;

  const targetFolder = selectedFolderId ? getItem(selectedFolderId) : null;
  const targetName = targetFolder?.name || "Raiz (Meus Documentos)";

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px] h-[550px] flex flex-col">
        <DialogHeader>
          <DialogTitle>Mover "{item.name}"</DialogTitle>
          <DialogDescription>
            Selecione a nova pasta de destino.
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex-1 flex flex-col overflow-hidden space-y-4">
            <div className="p-3 border rounded-md bg-muted/50 text-sm">
                <p className="font-medium mb-1">Destino Selecionado:</p>
                <div className="flex items-center gap-2 text-primary font-semibold">
                    <Folder className="w-4 h-4" />
                    {targetName}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                    Caminho: {currentPath.map(p => p.name).join(' / ') || 'Raiz'}
                </p>
            </div>
            
            <div className="flex-1 border rounded-md overflow-hidden">
                <FolderTree 
                    onFolderClick={handleFolderSelect} // Usando a nova prop para seleção
                    selectedFolderId={selectedFolderId} // Passando o ID selecionado para destaque
                />
            </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button 
            onClick={handleMove} 
            disabled={selectedFolderId === item.parentId}
            className="gap-2"
          >
            <ArrowRight className="w-4 h-4" />
            Mover para {targetName}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}