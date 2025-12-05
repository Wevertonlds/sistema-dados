import { useState, useMemo } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Briefcase, Trash2 } from "lucide-react";
import { toast as sonnerToast } from "sonner";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { POSITIONS } from "@/lib/hierarchy";

// Simulação de armazenamento de Cargos
const POSITIONS_KEY = "hr_positions";

function getPositions() {
    // Combina POSITIONS fixos com quaisquer cargos adicionados dinamicamente
    const dynamicPositions = JSON.parse(localStorage.getItem(POSITIONS_KEY) || '[]');
    const allPositions = [...new Set([...POSITIONS, ...dynamicPositions])];
    return allPositions.filter(p => p !== 'CEO');
}
function savePositions(positions: string[]) {
    localStorage.setItem(POSITIONS_KEY, JSON.stringify(positions));
}

interface ManagePositionsModalProps {
  open: boolean;
  onClose: () => void;
  onUpdate: (positions: string[]) => void;
}

export function ManagePositionsModal({ open, onClose, onUpdate }: ManagePositionsModalProps) {
  const [positions, setPositions] = useState<string[]>(getPositions);
  const [newPosition, setNewPosition] = useState("");

  // Cargos fixos que não podem ser removidos
  const fixedPositions = useMemo(() => new Set(POSITIONS.filter(p => p !== 'CEO')), []);

  const handleAdd = () => {
    const trimmedInput = newPosition.trim();
    if (trimmedInput && !positions.includes(trimmedInput)) {
      const updated = [...positions, trimmedInput].sort();
      savePositions(updated.filter(p => !fixedPositions.has(p))); // Salva apenas os dinâmicos
      setPositions(updated);
      onUpdate(updated);
      setNewPosition("");
      sonnerToast.success(`Cargo '${trimmedInput}' adicionado.`);
    } else if (positions.includes(trimmedInput)) {
        sonnerToast.warning("Cargo já existe.");
    }
  };
  
  const handleRemove = (posToRemove: string) => {
    if (fixedPositions.has(posToRemove)) {
        sonnerToast.error("Este cargo é fixo e não pode ser removido.");
        return;
    }
    const updated = positions.filter(p => p !== posToRemove);
    savePositions(updated.filter(p => !fixedPositions.has(p)));
    setPositions(updated);
    onUpdate(updated);
    sonnerToast.warning(`Cargo '${posToRemove}' removido.`);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="w-full max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Briefcase className="w-5 h-5" />
            Gerenciar Cargos
          </DialogTitle>
          <DialogDescription>
            Adicione ou remova cargos disponíveis para novos usuários.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
            <div className="space-y-2">
                <Label htmlFor="new-position">Adicionar Novo Cargo</Label>
                <div className="flex gap-2">
                    <Input
                        id="new-position"
                        placeholder="Nome do Cargo"
                        value={newPosition}
                        onChange={(e) => setNewPosition(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAdd();
                            }
                        }}
                    />
                    <Button type="button" size="icon" onClick={handleAdd} disabled={!newPosition.trim()}>
                        <Plus className="w-4 h-4" />
                    </Button>
                </div>
            </div>
            
            <Separator />
            
            <h4 className="font-medium">Cargos Atuais ({positions.length})</h4>
            <ScrollArea className="h-48 rounded-md border">
                <div className="p-2 space-y-1">
                    {positions.map(pos => (
                        <div key={pos} className="flex items-center justify-between p-2 hover:bg-muted/50 rounded-md">
                            <span className="text-sm">{pos}</span>
                            {!fixedPositions.has(pos) && (
                                <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="text-destructive h-8 w-8" 
                                    onClick={() => handleRemove(pos)}
                                >
                                    <Trash2 className="w-4 h-4" />
                                </Button>
                            )}
                            {fixedPositions.has(pos) && (
                                <span className="text-xs text-muted-foreground">Fixo</span>
                            )}
                        </div>
                    ))}
                    {positions.length === 0 && (
                        <p className="text-sm text-muted-foreground text-center py-4">Nenhum cargo cadastrado.</p>
                    )}
                </div>
            </ScrollArea>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Fechar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}