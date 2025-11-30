import { useState, useMemo } from "react";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface ApprovalRequestRowProps {
  request: AccessRequest & { requester: User };
}

export function ApprovalRequestRow({ request }: ApprovalRequestRowProps) {
  const { approveRequest, rejectRequest } = useAuth();

  const initialApprovedModules = useMemo(() => {
    const map: ApprovedModules = {};
    request.requestedModules.forEach(req => {
      map[req.moduleKey] = [req.permissionLevel];
    });
    return map;
  }, [request.requestedModules]);

  const [approvedModules, setApprovedModules] = useState<ApprovedModules>(initialApprovedModules);

  const handleModuleToggle = (moduleKey: ModuleKey, isChecked: boolean) => {
    setApprovedModules((prev) => {
      const newModules = { ...prev };
      if (isChecked) {
        // Restore the original requested level if checked
        const originalRequest = request.requestedModules.find(r => r.moduleKey === moduleKey);
        if (originalRequest) {
          newModules[moduleKey] = [originalRequest.permissionLevel];
        }
      } else {
        delete newModules[moduleKey];
      }
      return newModules;
    });
  };

  const handlePermissionChange = (moduleKey: ModuleKey, level: PermissionLevel) => {
    setApprovedModules((prev) => {
      const newModules = { ...prev };
      if (newModules[moduleKey]) {
        newModules[moduleKey] = [level];
      }
      return newModules;
    });
  };

  const handleApprove = () => {
    approveRequest(request.id, approvedModules);
  };

  const handleReject = () => {
    rejectRequest(request.id);
  };

  return (
    <TableRow>
      <TableCell>
        <div className="font-medium">{request.requester.fullName}</div>
        <div className="text-sm text-muted-foreground hidden md:inline">{request.requester.email}</div>
      </TableCell>
      <TableCell className="hidden sm:table-cell">{request.requester.position}</TableCell>
      <TableCell>
        <div className="flex flex-col gap-4">
          <p className="font-medium mb-2">Módulos Solicitados:</p>
          <div className="flex flex-col gap-3">
            {(request.requestedModules || []).map((req) => {
              const module = MODULES[req.moduleKey];
              const isApproved = !!approvedModules[req.moduleKey];
              const currentLevel = approvedModules[req.moduleKey]?.[0] || req.permissionLevel;
              const permissionKey = module.permissions[0]?.key;
              const permission = PERMISSIONS.find(p => p.key === permissionKey);

              return (
                <div key={req.moduleKey} className="p-3 rounded-md border bg-muted/50 flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <Checkbox
                      id={`${request.id}-${req.moduleKey}`}
                      checked={isApproved}
                      onCheckedChange={(checked) => handleModuleToggle(req.moduleKey, checked as boolean)}
                    />
                    <Label
                      htmlFor={`${request.id}-${req.moduleKey}`}
                      className="text-sm font-medium cursor-pointer"
                    >
                      {module.name}
                    </Label>
                  </div>
                  {isApproved && permission && (
                    <div className="flex items-center gap-2">
                        <Label className="text-xs font-normal text-muted-foreground">Nível:</Label>
                        <Select
                            value={currentLevel}
                            onValueChange={(v) => handlePermissionChange(req.moduleKey, v as PermissionLevel)}
                        >
                            <SelectTrigger className="h-8 w-[120px]">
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
                  {!isApproved && <Badge variant="destructive">Rejeitado</Badge>}
                </div>
              );
            })}
          </div>
          <p className="text-sm text-muted-foreground mt-2">Justificativa: {request.justification}</p>
        </div>
      </TableCell>
      <TableCell className="text-right align-top">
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