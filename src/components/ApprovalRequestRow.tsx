import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { AccessRequest, User } from "@/types/auth";
import { TableCell, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Check, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface ApprovalRequestRowProps {
  request: AccessRequest & { requester: User };
}

export function ApprovalRequestRow({ request }: ApprovalRequestRowProps) {
  const { approveRequest, rejectRequest } = useAuth();

  const [approvedModules, setApprovedModules] = useState<Set<string>>(() => {
    return new Set(request.requestedModules || []);
  });

  const handleModuleToggle = (moduleKey: string) => {
    setApprovedModules((prev) => {
      const newModules = new Set(prev);
      if (newModules.has(moduleKey)) {
        newModules.delete(moduleKey);
      } else {
        newModules.add(moduleKey);
      }
      return newModules;
    });
  };

  const handleApprove = () => {
    const finalApprovedModules = Array.from(approvedModules);

    if (finalApprovedModules.length > 0) {
      approveRequest(request.id, finalApprovedModules);
    } else {
      // If all modules are deselected, it's effectively a rejection.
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
          <p className="font-medium mb-2">Módulos Solicitados:</p>
          <div className="flex flex-wrap gap-4">
            {(request.requestedModules || []).map((moduleKey) => (
              <div key={moduleKey} className="flex items-center space-x-2 p-2 border rounded-md">
                <Checkbox
                  id={`${request.id}-${moduleKey}`}
                  checked={approvedModules.has(moduleKey)}
                  onCheckedChange={() => handleModuleToggle(moduleKey)}
                />
                <Label
                  htmlFor={`${request.id}-${moduleKey}`}
                  className="text-sm font-normal cursor-pointer"
                >
                  <Badge variant="secondary">{moduleKey}</Badge>
                </Label>
              </div>
            ))}
          </div>
          <p className="text-sm text-muted-foreground mt-2">Justificativa: {request.justification}</p>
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