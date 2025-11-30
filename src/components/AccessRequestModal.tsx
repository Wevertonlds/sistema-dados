import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ModuleKey } from "@/types/auth";
import { MODULES, getDefaultModulesForPosition } from "@/lib/hierarchy";
import { useAuth } from "@/contexts/AuthContext";
import { ScrollArea } from "@/components/ui/scroll-area";

interface AccessRequestModalProps {
  open: boolean;
  onClose: () => void;
}

export function AccessRequestModal({ open, onClose }: AccessRequestModalProps) {
  const { user, requestAccess } = useAuth();
  const [selectedModules, setSelectedModules] = useState<ModuleKey[]>([]);
  const [justification, setJustification] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!user) return null;

  const defaultModules = getDefaultModulesForPosition(user.position);
  const availableModules = Object.values(MODULES);

  const handleSubmit = async () => {
    if (selectedModules.length === 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      await requestAccess(selectedModules, justification);
      setSelectedModules([]);
      setJustification("");
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleModule = (moduleKey: ModuleKey) => {
    setSelectedModules((prev) =>
      prev.includes(moduleKey)
        ? prev.filter((m) => m !== moduleKey)
        : [...prev, moduleKey]
    );
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl">Solicitação de Acesso</DialogTitle>
          <DialogDescription>
            Selecione os módulos que você precisa acessar e justifique sua solicitação.
            Seu gestor direto será notificado para aprovação.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <div>
            <Label className="text-base font-semibold mb-3 block">
              Módulos Disponíveis para {user.position}
            </Label>
            <ScrollArea className="h-[300px] rounded-md border p-4">
              <div className="space-y-3">
                {availableModules.map((module) => {
                  const isDefault = defaultModules.includes(module.key);
                  const isSelected = selectedModules.includes(module.key);
                  
                  return (
                    <div
                      key={module.key}
                      className={`flex items-start space-x-3 p-3 rounded-lg transition-colors ${
                        isDefault ? "bg-primary/5 border border-primary/20" : "hover:bg-muted"
                      }`}
                    >
                      <Checkbox
                        id={module.key}
                        checked={isSelected}
                        onCheckedChange={() => toggleModule(module.key)}
                        className="mt-1"
                      />
                      <div className="flex-1">
                        <Label
                          htmlFor={module.key}
                          className="font-medium cursor-pointer flex items-center gap-2"
                        >
                          {module.name}
                          {isDefault && (
                            <span className="text-xs bg-primary text-primary-foreground px-2 py-0.5 rounded">
                              Padrão
                            </span>
                          )}
                        </Label>
                        <p className="text-sm text-muted-foreground mt-1">
                          {module.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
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

          {selectedModules.length > 0 && (
            <div className="bg-accent/50 p-3 rounded-lg">
              <p className="text-sm font-medium">
                Módulos selecionados: {selectedModules.length}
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
            disabled={selectedModules.length === 0 || isSubmitting}
          >
            {isSubmitting ? "Enviando..." : "Enviar Solicitação"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
