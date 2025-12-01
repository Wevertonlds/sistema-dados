import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { User } from "@/types/auth";
import { HistoryEntry, HistoryEntryType } from "@/types/hr";
import { toast as sonnerToast } from "sonner";

const historyTypes: HistoryEntryType[] = [
  "Contratação", "Promoção", "Alteração Salarial", "Feedback", "Advertência", "Férias", "Desligamento", "Outro"
];

interface AddHistoryEntryModalProps {
  employee: User;
  open: boolean;
  onClose: () => void;
}

export function AddHistoryEntryModal({ employee, open, onClose }: AddHistoryEntryModalProps) {
  const { user: currentUser, updateUser } = useAuth();
  const [type, setType] = useState<HistoryEntryType | "">("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!type || !description.trim() || !currentUser) return;
    setIsSubmitting(true);

    const newEntry: HistoryEntry = {
      id: Math.random().toString(36).substr(2, 9),
      date: new Date().toISOString(),
      type,
      description,
      authorId: currentUser.id,
    };

    const updatedHistory = [newEntry, ...(employee.employmentHistory || [])];

    try {
      await updateUser(employee.id, { employmentHistory: updatedHistory });
      sonnerToast.success("Evento adicionado ao histórico do colaborador.");
      setType("");
      setDescription("");
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Adicionar ao Histórico de {employee.fullName}</DialogTitle>
          <DialogDescription>
            Registre um novo evento na linha do tempo profissional do colaborador.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="type">Tipo de Evento</Label>
            <Select value={type} onValueChange={(value) => setType(value as HistoryEntryType)}>
              <SelectTrigger id="type">
                <SelectValue placeholder="Selecione o tipo" />
              </SelectTrigger>
              <SelectContent>
                {historyTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              placeholder="Descreva o evento..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting || !type || !description.trim()}>
            {isSubmitting ? "Salvando..." : "Salvar Registro"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}