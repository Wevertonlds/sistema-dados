import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/contexts/AuthContext";
import { User, Position, ModuleKey, PermissionLevel, ApprovedModules } from "@/types/auth";
import { POSITIONS, MODULES } from "@/lib/hierarchy";

interface EditUserModalProps {
  user: User;
  open: boolean;
  onClose: () => void;
}

const PERMISSIONS: { key: PermissionLevel; label: string }[] = [
  { key: "read", label: "Ler" },
  { key: "insert", label: "Inserir" },
  { key: "edit", label: "Editar" },
  { key: "delete", label: "Excluir" },
];

export function EditUserModal({ user, open, onClose }: EditUserModalProps) {
  const { updateUser } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [position, setPosition] = useState<Position>(user.position);
  const [isActive, setIsActive] = useState(user.isActive);
  const [approvedModules, setApprovedModules] = useState<ApprovedModules>(user.approvedModules || {});

  useEffect(() => {
    setPosition(user.position);
    setIsActive(user.isActive);
    setApprovedModules(user.approvedModules || {});
  }, [user]);

  const handlePermissionToggle = (moduleKey: ModuleKey, permission: PermissionLevel) => {
    setApprovedModules(prev => {
      const newModules = { ...prev };
      const permissions = new Set(newModules[moduleKey] || []);
      if (permissions.has(permission)) {
        permissions.delete(permission);
      } else {
        permissions.add(permission);
      }
      newModules[moduleKey] = Array.from(permissions);
      return newModules;
    });
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      await updateUser(user.id, {
        position,
        isActive,
        approvedModules,
      });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Editar Usuário: {user.fullName}</DialogTitle>
          <DialogDescription>
            Altere o cargo, status e permissões do usuário.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-6 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="position">Cargo (Delegação)</Label>
              <Select value={position} onValueChange={(v) => setPosition(v as Position)}>
                <SelectTrigger id="position">
                  <SelectValue placeholder="Selecione o cargo" />
                </SelectTrigger>
                <SelectContent>
                  {POSITIONS.map((pos) => (
                    <SelectItem key={pos} value={pos}>{pos}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Status (Revogação)</Label>
              <div className="flex items-center space-x-2 pt-2">
                <Switch id="status" checked={isActive} onCheckedChange={setIsActive} />
                <Label htmlFor="status">{isActive ? "Ativo" : "Inativo"}</Label>
              </div>
            </div>
          </div>
          <div>
            <Label className="text-base font-semibold mb-3 block">
              Permissões de Módulos (Revogação Granular)
            </Label>
            <ScrollArea className="h-[300px] rounded-md border p-4">
              <div className="space-y-4">
                {Object.values(MODULES).map((module) => (
                  <div key={module.key} className="p-4 rounded-lg border bg-card">
                    <Label className="font-medium text-base">{module.name}</Label>
                    <div className="flex flex-wrap gap-4 mt-3">
                      {PERMISSIONS.map((p) => (
                        <div key={p.key} className="flex items-center space-x-2">
                          <Checkbox
                            id={`edit-${user.id}-${module.key}-${p.key}`}
                            checked={approvedModules[module.key]?.includes(p.key)}
                            onCheckedChange={() => handlePermissionToggle(module.key, p.key)}
                          />
                          <Label htmlFor={`edit-${user.id}-${module.key}-${p.key}`} className="text-sm font-normal cursor-pointer">
                            {p.label}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>Cancelar</Button>
          <Button onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? "Salvando..." : "Salvar Alterações"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}