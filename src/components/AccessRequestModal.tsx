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

// Mapeamento de níveis de permissão para rótulos em Português
const PERMISSION_LABELS: Record<PermissionLevel, string> = {
    VIEW: "Ler",
    INSERT: "Inserir",
    EDIT: "Editar",
    DELETE: "Excluir",
    UPLOAD: "Upload",
    DOWNLOAD: "Download",
    FULL: "Completo",
};

export function AccessRequestModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, requestAccess } = useAuth();
  // O estado agora armazena um array de PermissionLevel para cada ModuleKey
  const [selectedPermissions, setSelectedPermissions] = useState<Map<ModuleKey, PermissionLevel[]>>(new Map());
  const [justification, setJustification] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const availableModules = useMemo(() => Object.values(MODULES), []);

  if (!user) return null;

  const handleSubmit = async () => {
    const requestedModulesForApi: RequestedModule[] = Array.from(selectedPermissions.entries())
        .filter(([, levels]) => levels.length > 0)
        .map(([moduleKey, levels]) => ({
            moduleKey,
            // Para a API, enviamos o nível mais alto solicitado (ou o primeiro, se houver múltiplos)
            permissionLevel: levels[levels.length - 1] || "VIEW", 
        }));

    if (requestedModulesForApi.length === 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      await requestAccess(requestedModulesForApi, justification);
      setSelectedPermissions(new Map());
      setJustification("");
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePermissionToggle = (moduleKey: ModuleKey, level: PermissionLevel, isChecked: boolean) => {
    setSelectedPermissions((prev) => {
      const newSelected = new Map(prev);
      let currentLevels = newSelected.get(moduleKey) || [];

      if (isChecked) {
        if (!currentLevels.includes(level)) {
          currentLevels = [...currentLevels, level].sort(); // Adiciona e ordena
        }
      } else {
        currentLevels = currentLevels.filter(l => l !== level);
      }

      if (currentLevels.length > 0) {
        newSelected.set(moduleKey, currentLevels);
      } else {
        newSelected.delete(moduleKey);
      }
      return newSelected;
    });
  };

  const totalSelectedModules = selectedPermissions.size;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="text-2xl">Solicitação de Acesso</DialogTitle>
          <DialogDescription>
            Selecione os módulos necessários e os níveis de permissão desejados.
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
                  const permissionKey = module.permissions[0]?.key;
                  const permission = PERMISSIONS.find(p => p.key === permissionKey);
                  const selectedLevels = selectedPermissions.get(module.key) || [];
                  const isModuleSelected = selectedLevels.length > 0;

                  if (!permission) return null;

                  return (
                    <div key={module.key} className="p-4 rounded-lg border bg-card space-y-3">
                      <div className="flex items-start justify-between">
                          <div>
                              <Label htmlFor={module.key} className="font-medium text-base">
                              {module.name}
                              </Label>
                              <p className="text-sm text-muted-foreground mt-1">
                              {module.description}
                              </p>
                          </div>
                      </div>
                      
                      <div className="flex flex-wrap gap-4 pt-2 border-t">
                          {permission.levels.map(level => (
                              <div key={level} className="flex items-center space-x-2">
                                  <Checkbox
                                      id={`${module.key}-${level}`}
                                      checked={selectedLevels.includes(level)}
                                      onCheckedChange={(checked) => handlePermissionToggle(module.key, level, checked as boolean)}
                                  />
                                  <Label htmlFor={`${module.key}-${level}`} className="text-sm font-medium cursor-pointer">
                                      {PERMISSION_LABELS[level] || level}
                                  </Label>
                              </div>
                          ))}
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

          {totalSelectedModules > 0 && (
            <div className="bg-accent/50 p-3 rounded-lg">
              <p className="text-sm font-medium">
                Módulos selecionados: <Badge variant="secondary">{totalSelectedModules}</Badge>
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
            disabled={totalSelectedModules === 0 || isSubmitting}
          >
            {isSubmitting ? "Enviando..." : "Enviar Solicitação"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}