import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { MembershipStatus } from "@/types/auth";

interface ActionModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (status: MembershipStatus, notes: string) => void;
  action: MembershipStatus;
}

const actionConfig: Record<MembershipStatus, { title: string; description: string; buttonText: string; variant: "default" | "destructive" | "outline" }> = {
  APROVADO: { title: "Aprovar Ficha", description: "A ficha será marcada como aprovada.", buttonText: "Sim, Aprovar", variant: "default" },
  REJEITADO: { title: "Rejeitar Ficha", description: "A ficha será marcada como rejeitada.", buttonText: "Sim, Rejeitar", variant: "destructive" },
  REVISAR_DOCUMENTOS: { title: "Solicitar Revisão", description: "A ficha voltará para o status de revisão de documentos.", buttonText: "Solicitar Revisão", variant: "outline" },
  PENDENTE: { title: "Reverter para Pendente", description: "A ficha voltará para o status pendente.", buttonText: "Reverter", variant: "outline" },
};

export function ActionModal({ open, onClose, onConfirm, action }: ActionModalProps) {
  const [notes, setNotes] = useState("");
  const config = actionConfig[action];

  const handleConfirm = () => {
    onConfirm(action, notes);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{config.title}</DialogTitle>
          <DialogDescription>{config.description}</DialogDescription>
        </DialogHeader>
        <div className="py-4 space-y-2">
          <Label htmlFor="notes">Observações (Opcional)</Label>
          <Textarea
            id="notes"
            placeholder="Adicione uma observação sobre esta ação..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button variant={config.variant} onClick={handleConfirm}>{config.buttonText}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}