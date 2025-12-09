import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { AccessRequest, User, ApprovedModules, PermissionLevel, ModuleKey } from "@/types/auth";
import { TableCell, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Check, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { MODULES } from "@/lib/hierarchy";
import { PERMISSIONS } from "@/lib/permissions";
import { formatPosition, cn } from "@/lib/utils";

const PERMISSION_LABELS: Record<PermissionLevel, string> = {
    VIEW: "Ler",
    INSERT: "Inserir",
    EDIT: "Editar",
    DELETE: "Excluir",
    UPLOAD: "Upload",
    DOWNLOAD: "Download",
    FULL: "Completo",
};

interface ApprovalRequestRowProps {
  request: AccessRequest & { requester: User };
}

export function ApprovalRequestRow({ request }: ApprovalRequestRowProps) {
  const { approveRequest, rejectRequest } = useAuth();

  const [approvedModules, setApprovedModules] = useState<ApprovedModules>(() => {
    const map: ApprovedModules = {};
    request.requestedModules.forEach(req => {
      // Inicializa com todas as permissões que foram solicitadas
      map[req.moduleKey] = req.permissionLevels;
    });
    return map;
  });

  const handlePermissionToggle = (moduleKey: ModuleKey, level: PermissionLevel, isChecked: boolean) => {
    setApprovedModules((prev) => {
      const newModules = { ...prev };
      let currentLevels = newModules[moduleKey] || [];

      if (isChecked) {
        if (!currentLevels.includes(level)) {
          currentLevels = [...currentLevels, level].sort();
        }
      } else {
        currentLevels = currentLevels.filter(l => l !== level);
      }

      if (currentLevels.length > 0) {
        newModules[moduleKey] = currentLevels;
      } else {
        delete newModules[moduleKey];
      }
      return newModules;
    });
  };

  const handleApprove = () => {
    const finalApprovedModules: ApprovedModules = {};
    for (const key in approvedModules) {
        if (approvedModules[key as ModuleKey] && approvedModules[key as ModuleKey]!.length > 0) {
            finalApprovedModules[key as ModuleKey] = approvedModules[key as ModuleKey];
        }
    }
    
    approveRequest(request.id, finalApprovedModules);
  };

  const handleReject = () => {
    rejectRequest(request.id);
  };

  return (
    <TableRow>
      <TableCell className="whitespace-nowrap">
        <div className="font-medium">{request.requester.fullName}</div>
        <div className="text-sm text-muted-foreground hidden md:inline">{request.requester.email}</div>
      </TableCell>
      <TableCell className="hidden sm:table-cell whitespace-nowrap">{formatPosition(request.requester.position)}</TableCell>
      <TableCell>
        <div className="flex flex-col gap-4">
          <p className="font-medium mb-2">Módulos e Permissões:</p>
          <div className="flex flex-col gap-3">
            {(request.requestedModules || []).map((req) => {
              const module = MODULES[req.moduleKey];
              const permissionKey = module.permissions[0]?.key;
              const permission = PERMISSIONS.find(p => p.key === permissionKey);
              
              if (!permission) return null;

              const grantedLevels = approvedModules[req.moduleKey] || [];
              const isModuleApproved = grantedLevels.length > 0;

              return (
                <div key={req.moduleKey} className="p-3 rounded-md border bg-muted/50 space-y-2">
                  <p className="font-semibold text-sm">{module.name}</p>
                  
                  <div className="flex flex-wrap gap-4">
                    {permission.levels.map(level => {
                        const isChecked = grantedLevels.includes(level);
                        return (
                            <div key={level} className="flex items-center space-x-2">
                                <Checkbox
                                    id={`${request.id}-${req.moduleKey}-${level}`}
                                    checked={isChecked}
                                    onCheckedChange={(checked) => handlePermissionToggle(req.moduleKey, level, checked as boolean)}
                                />
                                <Label 
                                    htmlFor={`${request.id}-${req.moduleKey}-${level}`}
                                    className={cn(
                                        "text-sm font-medium cursor-pointer whitespace-nowrap",
                                        isChecked && "font-semibold text-foreground" // Aplica negrito e cor forte
                                    )}
                                >
                                    {PERMISSION_LABELS[level] || level}
                                </Label>
                            </div>
                        );
                    })}
                  </div>
                  
                  {!isModuleApproved && <Badge variant="destructive" className="mt-2">Rejeitado</Badge>}
                </div>
              );
            })}
          </div>
          <p className="text-sm text-muted-foreground mt-2">Justificativa: {request.justification}</p>
        </div>
      </TableCell>
      <TableCell className="text-right align-top whitespace-nowrap">
        <div className="flex gap-2 justify-end">
          <Button size="icon" variant="outline" className="text-success hover:text-success" onClick={handleApprove} disabled={Object.keys(approvedModules).length === 0}>
            <Check className="w-4 h-4" />
          </Button>
          <Button size="icon" variant="outline" className="text-destructive hover:text-destructive" onClick={handleReject}>
            <X className="w-4 h-4" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}