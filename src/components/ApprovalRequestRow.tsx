import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { AccessRequest, User, ModuleKey, PermissionLevel, RequestedModule } from "@/types/auth";
import { MODULES } from "@/lib/hierarchy";
import { TableCell, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Check, X } from "lucide-react";

interface ApprovalRequestRowProps {
  request: AccessRequest & { requester: User };
}

const PERMISSIONS: { key: PermissionLevel; label: string }[] = [
  { key: "read", label: "Ler" },
  { key: "insert", label: "Inserir" },
  { key: "edit", label: "Editar" },
  { key: "delete", label: "Excluir" },
];

export function ApprovalRequestRow({ request }: ApprovalRequestRowProps) {
  const { approveRequest, rejectRequest } = useAuth();

  const [approvedModules, setApprovedModules] = useState<Record<ModuleKey, Set<PermissionLevel>>>(() => {
    const initialState: Record<ModuleKey, Set<PermissionLevel>> = {};
    request.requestedModules.forEach((reqModule: any) => {
      const isNewFormat = typeof reqModule === "object" && reqModule !== null && "key" in reqModule;
      if (isNewFormat) {
        initialState[reqModule.key] = new Set(reqModule.permissions);
      } else {
        const key = reqModule as ModuleKey;
        initialState[key] = new Set(["read", "insert", "edit", "delete"]);
      }
    });
    return initialState;
  });

  const handlePermissionToggle = (moduleKey: ModuleKey, permission: PermissionLevel) => {
    setApprovedModules((prev) => {
      const newModules = { ...prev };
      const permissions = newModules[moduleKey] ? new Set(newModules[moduleKey]) : new Set();

      if (permissions.has(permission)) {
        permissions.delete(permission);
      } else {
        permissions.add(permission);
      }

      newModules[moduleKey] = permissions;
      return newModules;
    });
  };

  const handleApprove = () => {
    const finalApprovedModules: RequestedModule[] = Object.entries(approvedModules)
      .map(([key, permissionsSet]) => ({
        key: key as ModuleKey,
        permissions: Array.from(permissionsSet),
      }))
      .filter((module) => module.permissions.length > 0);

    if (finalApprovedModules.length > 0) {
      approveRequest(request.id, finalApprovedModules);
    } else {
      // If all permissions are deselected, it's effectively a rejection.
      rejectRequest(request.id);
    }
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
          {Object.keys(approvedModules).map((moduleKeyStr) => {
            const moduleKey = moduleKeyStr as ModuleKey;
            const moduleInfo = MODULES[moduleKey];
            if (!moduleInfo) return null;

            return (
              <div key={moduleKey}>
                <p className="font-medium mb-2">{moduleInfo.name}</p>
                <div className="flex flex-wrap gap-4">
                  {PERMISSIONS.map((p) => (
                    <div key={p.key} className="flex items-center space-x-2">
                      <Checkbox
                        id={`${request.id}-${moduleKey}-${p.key}`}
                        checked={approvedModules[moduleKey]?.has(p.key)}
                        onCheckedChange={() => handlePermissionToggle(moduleKey, p.key)}
                      />
                      <Label
                        htmlFor={`${request.id}-${moduleKey}-${p.key}`}
                        className="text-sm font-normal cursor-pointer"
                      >
                        {p.label}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </TableCell>
      <TableCell className="text-right align-top">
        <div className="flex gap-2 justify-end">
          <Button size="icon" variant="outline" className="text-success hover:text-success" onClick={handleApprove}>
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