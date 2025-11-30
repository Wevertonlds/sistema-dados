import { useState, useMemo } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { MODULES } from "@/lib/hierarchy";
import { PERMISSIONS, PermissionLevel } from "@/lib/permissions";
import { RequestedModule, ModuleKey } from "@/types/auth";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function AccessRequestModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, requestAccess } = useAuth();
  const [selectedModules, setSelectedModules] = useState<Map<ModuleKey, PermissionLevel>>(new Map());
  const [justification, setJustification] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const availableModules = useMemo(() => Object.values(MODULES), []);

  if (!user) return null;

  const handleSubmit = async () => {
    const requestedModulesForApi: RequestedModule[] = Array.from(selectedModules.entries()).map(([moduleKey, permissionLevel]) => ({
      moduleKey,
      permissionLevel,
    }));

    if (requestedModulesForApi.length === 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      await requestAccess(requestedModulesForApi, justification);
      setSelectedModules(new Map());
      setJustification("");
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleModuleToggle = (moduleKey: ModuleKey, isChecked: boolean) => {
    setSelectedModules((prev) => {
      const newSelected = new Map(prev);
      if (isChecked) {
        // Set default permission level when module is selected
        const module = MODULES[moduleKey];
        const defaultLevel = module.permissions[0]?.defaultLevel || "READ";
        newSelected.set(moduleKey, defaultLevel);
      } else {
        newSelected.delete(moduleKey);
      }
      return newSelected;
    });
  };

  const handlePermissionChange = (moduleKey: ModuleKey, level: PermissionLevel) => {
    setSelectedModules((prev) => {
      const newSelected = new Map(prev);
      if (newSelected.has(moduleKey)) {
        newSelected.set(moduleKey, level);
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
            Selecione os módulos necessários e o nível de permissão desejado.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <div>
            <Label className="text-base font-semibold mb-3 block">
              Módulos Disponíveis
            </Label>
            <ScrollArea className="h-[350px] rounded-md border p-4">
              <div className="space-y-4">
                {availableModules.map((module) => {
                  const isSelected = selectedModules.has(module.key);
                  const currentLevel = selectedModules.get(module.key);
                  const permissionKey = module.permissions[0]?.key;
                  const permission = PERMISSIONS.find(p => p.key === permissionKey);

                  return (
                    <div key={module.key} className="p-4 rounded-lg border bg-card flex items-start justify-between">
                      <div>
                          <Label htmlFor={module.key} className="font-medium text-base">
                          {module.name}
                          </Label>
                          <p className="text-sm text-muted-foreground mt-1 mb-3">
                          {module.description}
                          </p>
                          {isSelected && permission && (
                            <div className="flex items-center gap-2 mt-2">
                                <Label className="text-xs font-normal text-muted-foreground">Nível:</Label>
                                <Select
                                    value={currentLevel}
                                    onValueChange={(v) => handlePermissionChange(module.key, v as PermissionLevel)}
                                >
                                    <SelectTrigger className="h-8 w-[150px]">
                                        <SelectValue placeholder="Nível" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {permission.levels.map(level => (
                                            <SelectItem key={level} value={level}>
                                                {level}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                          )}
                      </div>
                      <div className="flex items-center space-x-2 pt-1">
                          <Checkbox
                              id={module.key}
                              checked={isSelected}
                              onCheckedChange={(checked) => handleModuleToggle(module.key, checked as boolean)}
                          />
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