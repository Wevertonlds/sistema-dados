import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";

// Lista de módulos temporária para o novo sistema
const AVAILABLE_MODULES = [
    { key: "dashboard", name: "Dashboard Principal", description: "Acesso à visão geral do sistema." },
    { key: "inventory", name: "Inventário", description: "Gerenciamento de estoque e produtos." },
    { key: "billing", name: "Faturamento", description: "Emissão e controle de notas fiscais." },
    { key: "hr", name: "Recursos Humanos", description: "Gestão de pessoal e folha de pagamento." },
    { key: "crm", name: "CRM", description: "Gestão de relacionamento com clientes." },
];

export function AccessRequestModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, requestAccess } = useAuth();
  const [selectedModules, setSelectedModules] = useState<Set<string>>(new Set());
  const [justification, setJustification] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!user) return null;

  const handleSubmit = async () => {
    const requestedModulesForApi = Array.from(selectedModules);

    if (requestedModulesForApi.length === 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      await requestAccess(requestedModulesForApi, justification);
      setSelectedModules(new Set());
      setJustification("");
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleModule = (moduleKey: string) => {
    setSelectedModules((prev) => {
      const newSelected = new Set(prev);
      if (newSelected.has(moduleKey)) {
        newSelected.delete(moduleKey);
      } else {
        newSelected.add(moduleKey);
      }
      return newSelected;
    });
  };

  const totalSelected = selectedModules.size;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="text-2xl">Solicitação de Acesso</DialogTitle>
          <DialogDescription>
            Selecione os módulos necessários e justifique sua solicitação.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <div>
            <Label className="text-base font-semibold mb-3 block">
              Módulos Disponíveis
            </Label>
            <ScrollArea className="h-[350px] rounded-md border p-4">
              <div className="space-y-4">
                {AVAILABLE_MODULES.map((module) => (
                  <div key={module.key} className="p-4 rounded-lg border bg-card flex items-start justify-between">
                    <div>
                        <Label htmlFor={module.key} className="font-medium text-base">
                        {module.name}
                        </Label>
                        <p className="text-sm text-muted-foreground mt-1 mb-3">
                        {module.description}
                        </p>
                    </div>
                    <div className="flex items-center space-x-2 pt-1">
                        <Checkbox
                            id={module.key}
                            checked={selectedModules.has(module.key)}
                            onCheckedChange={() => toggleModule(module.key)}
                        />
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>

          <div>
            <Label htmlFor="justification" className="text-base font-semibold">
              Justificativa da Solicitação
            </Label>
            <Textarea
              id="justification"
              placeholder="Explique por que você precisa acessar estes módulos..."
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
              className="mt-2 min-h-[100px]"
            />
          </div>

          {totalSelected > 0 && (
            <div className="bg-accent/50 p-3 rounded-lg">
              <p className="text-sm font-medium">
                Módulos selecionados: <Badge variant="secondary">{totalSelected}</Badge>
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={totalSelected === 0 || isSubmitting}
          >
            {isSubmitting ? "Enviando..." : "Enviar Solicitação"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}