import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Building2, Trash2 } from "lucide-react";
import { toast as sonnerToast } from "sonner";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";

// Simulação de armazenamento de Departamentos
const DEPARTMENTS_KEY = "hr_departments";

function getDepartments() {
    return JSON.parse(localStorage.getItem(DEPARTMENTS_KEY) || '["Comercial", "TI", "Financeiro", "Logística"]');
}
function saveDepartments(departments: string[]) {
    localStorage.setItem(DEPARTMENTS_KEY, JSON.stringify(departments));
}

interface ManageDepartmentsModalProps {
  open: boolean;
  onClose: () => void;
  onUpdate: (departments: string[]) => void;
}

export function ManageDepartmentsModal({ open, onClose, onUpdate }: ManageDepartmentsModalProps) {
  const [departments, setDepartments] = useState<string[]>(getDepartments);
  const [newDepartment, setNewDepartment] = useState("");

  const handleAdd = () => {
    const trimmedInput = newDepartment.trim();
    if (trimmedInput && !departments.includes(trimmedInput)) {
      const updated = [...departments, trimmedInput].sort();
      saveDepartments(updated);
      setDepartments(updated);
      onUpdate(updated);
      setNewDepartment("");
      sonnerToast.success(`Departamento '${trimmedInput}' adicionado.`);
    } else if (departments.includes(trimmedInput)) {
        sonnerToast.warning("Departamento já existe.");
    }
  };
  
  const handleRemove = (deptToRemove: string) => {
    const updated = departments.filter(d => d !== deptToRemove);
    saveDepartments(updated);
    setDepartments(updated);
    onUpdate(updated);
    sonnerToast.warning(`Departamento '${deptToRemove}' removido.`);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="w-full max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building2 className="w-5 h-5" />
            Gerenciar Departamentos
          </DialogTitle>
          <DialogDescription>
            Adicione ou remova departamentos disponíveis para novos usuários.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
            <div className="space-y-2">
                <Label htmlFor="new-department">Adicionar Novo Departamento</Label>
                <div className="flex gap-2">
                    <Input
                        id="new-department"
                        placeholder="Nome do Departamento"
                        value={newDepartment}
                        onChange={(e) => setNewDepartment(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAdd();
                            }
                        }}
                    />
                    <Button type="button" size="icon" onClick={handleAdd} disabled={!newDepartment.trim()}>
                        <Plus className="w-4 h-4" />
                    </Button>
                </div>
            </div>
            
            <Separator />
            
            <h4 className="font-medium">Departamentos Atuais ({departments.length})</h4>
            <ScrollArea className="h-48 rounded-md border">
                <div className="p-2 space-y-1">
                    {departments.map(dept => (
                        <div key={dept} className="flex items-center justify-between p-2 hover:bg-muted/50 rounded-md">
                            <span className="text-sm">{dept}</span>
                            <Button 
                                variant="ghost" 
                                size="icon" 
                                className="text-destructive h-8 w-8" 
                                onClick={() => handleRemove(dept)}
                            >
                                <Trash2 className="w-4 h-4" />
                            </Button>
                        </div>
                    ))}
                    {departments.length === 0 && (
                        <p className="text-sm text-muted-foreground text-center py-4">Nenhum departamento cadastrado.</p>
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