import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { AccessRequest, User, ApprovedModules, PermissionLevel, ModuleKey } from "@/types/auth";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Check, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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

interface ApprovalRequestCardProps {
  request: AccessRequest & { requester: User };
}

export function ApprovalRequestCard({ request }: ApprovalRequestCardProps) {
  const { approveRequest, rejectRequest } = useAuth();

  const [approvedModules, setApprovedModules] = useState<ApprovedModules>(() => {
    const map: ApprovedModules = {};
    request.requestedModules.forEach(req => {
      map[req.moduleKey] = req.permissionLevels;
    });
    return map;
  });

  const handlePermissionToggle = (moduleKey: ModuleKey, level: PermissionLevel, isChecked: boolean) => {
    setApprovedModules((prev) => {
      const newModules = { ...prev };
      let currentLevels = newModules[moduleKey] || [];
      if (isChecked) {
        if (!currentLevels.includes(level)) currentLevels = [...currentLevels, level].sort();
      } else {
        currentLevels = currentLevels.filter(l => l !== level);
      }
      if (currentLevels.length > 0) newModules[moduleKey] = currentLevels;
      else delete newModules[moduleKey];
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

  const handleReject = () => rejectRequest(request.id);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{request.requester.fullName}</CardTitle>
        <CardDescription>{formatPosition(request.requester.position)}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          {(request.requestedModules || []).map((req) => {
            const module = MODULES[req.moduleKey];
            const permissionKey = module.permissions[0]?.key;
            const permission = PERMISSIONS.find(p => p.key === permissionKey);
            if (!permission) return null;
            const grantedLevels = approvedModules[req.moduleKey] || [];
            return (
              <div key={req.moduleKey} className="p-3 rounded-md border bg-muted/50 space-y-2">
                <p className="font-semibold text-sm">{module.name}</p>
                <div className="flex flex-wrap gap-x-4 gap-y-2">
                  {permission.levels.map(level => {
                    const isChecked = grantedLevels.includes(level);
                    return (
                        <div key={level} className="flex items-center space-x-2">
                          <Checkbox
                            id={`${request.id}-mob-${req.moduleKey}-${level}`}
                            checked={isChecked}
                            onCheckedChange={(checked) => handlePermissionToggle(req.moduleKey, level, checked as boolean)}
                          />
                          <Label 
                            htmlFor={`${request.id}-mob-${req.moduleKey}-${level}`} 
                            className={cn(
                                "text-sm font-medium cursor-pointer",
                                isChecked && "font-semibold text-foreground" // Aplica negrito e cor forte
                            )}
                          >
                            {PERMISSION_LABELS[level] || level}
                          </Label>
                        </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
        <p className="text-sm text-muted-foreground pt-2 border-t">
          <span className="font-medium text-foreground">Justificativa:</span> {request.justification}
        </p>
      </CardContent>
      <CardFooter className="flex justify-end gap-2">
        <Button size="icon" variant="outline" className="text-destructive hover:text-destructive" onClick={handleReject}>
          <X className="w-4 h-4" />
        </Button>
        <Button size="icon" variant="outline" className="text-success hover:text-success" onClick={handleApprove} disabled={Object.keys(approvedModules).length === 0}>
          <Check className="w-4 h-4" />
        </Button>
      </CardFooter>
    </Card>
  );
}