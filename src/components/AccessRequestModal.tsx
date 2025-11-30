import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ModuleKey, PermissionLevel, RequestedModule } from "@/types/auth";
import { MODULES } from "@/lib/hierarchy";
import { useAuth } from "@/contexts/AuthContext";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";

interface AccessRequestModalProps {
  open: boolean;
  onClose: () => void;
}

const PERMISSIONS: { key: PermissionLevel; label: string }[] = [
  { key: "read", label: "Ler" },
  { key: "insert", label: "Inserir" },
  { key: "edit", label: "Editar" },
  { key: "delete", label: "Excluir" },
];

export function AccessRequestModal({ open, onClose }: AccessRequestModalProps) {
  const { user, requestAccess } = useAuth();
  const [selectedModules, setSelectedModules] = useState<Record<ModuleKey, Set<PermissionLevel>>>({});
  const [justification, setJustification] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!user) return null;

  const availableModules = Object.values(MODULES);

  const handleSubmit = async () => {
    const requestedModulesForApi: RequestedModule[] = Object.entries(selectedModules)
      .map(([key, permissionsSet]) => ({
        key: key as ModuleKey,
        permissions: Array.from(permissionsSet),
      }))
      .filter(module => module.permissions.length > 0);

    if (requestedModulesForApi.length === 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      await requestAccess(requestedModulesForApi, justification);
      setSelectedModules({});
      setJustification("");
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const togglePermission = (moduleKey: ModuleKey, permission: PermissionLevel) => {
    setSelectedModules((prev) => {
      const newSelected = { ...prev };
      if (!newSelected[moduleKey]) {
        newSelected[moduleKey] = new Set();
      }
      
      const permissions = newSelected[moduleKey];
      if (permissions.has(permission)) {
        permissions.delete(permission);
      } else {
        permissions.add(permission);
      }

      if (permissions.size === 0) {
        delete newSelected[moduleKey];
      }

      return newSelected;
    });
  };

  const totalSelected = Object.keys(selectedModules).length;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="text-2xl">Solicitação de Acesso</DialogTitle>
          <DialogDescription>
            Selecione os módulos e as permissões necessárias. Justifique sua solicitação.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <div>
            <Label className="text-base font-semibold mb-3 block">
              Módulos e Permissões
            </Label>
            <ScrollArea className="h-[350px] rounded-md border p-4">
              <div className="space-y-4">
                {availableModules.map((module) => (
                  <div key={module.key} className="p-4 rounded-lg border bg-card">
                    <Label htmlFor={module.key} className="font-medium text-base">
                      {module.name}
                    </Label>
                    <p className="text-sm text-muted-foreground mt-1 mb-3">
                      {module.description}
                    </p>
                    <div className="flex flex-wrap gap-4">
                      {PERMISSIONS.map((permission) => (
                        <div key={permission.key} className="flex items-center space-x-2">
                          <Checkbox
                            id={`${module.key}-${permission.key}`}
                            checked={selectedModules[module.key]?.has(permission.key)}
                            onCheckedChange={() => togglePermission(module.key, permission.key)}
                          />
                          <Label
                            htmlFor={`${module.key}-${permission.key}`}
                            className="text-sm font-normal cursor-pointer"
                          >
                            {permission.label}
                          </Label>
                        </div>
                      ))}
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
              placeholder="Explique por que você precisa acessar estes módulos com estas permissões..."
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