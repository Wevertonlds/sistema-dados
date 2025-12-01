import { useState } from "react";
import { User } from "@/types/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Edit } from "lucide-react";
import { format } from "date-fns";
import { EditEmployeeModal } from "./EditEmployeeModal";

interface EmployeeProfileTabProps {
  employee: User;
}

function InfoField({ label, value }: { label: string; value: string | undefined }) {
  return (
    <div>
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      <p className="text-base">{value || "Não informado"}</p>
    </div>
  );
}

export function EmployeeProfileTab({ employee }: EmployeeProfileTabProps) {
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-2xl">{employee.fullName}</CardTitle>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant="outline">{employee.position}</Badge>
              <Badge variant={employee.isActive ? "default" : "destructive"}>
                {employee.isActive ? "Ativo" : "Inativo"}
              </Badge>
            </div>
          </div>
          <Button variant="outline" size="icon" onClick={() => setIsEditModalOpen(true)}>
            <Edit className="w-4 h-4" />
          </Button>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <InfoField label="Email" value={employee.email} />
          <InfoField label="Telefone" value={employee.phone} />
          <InfoField label="Departamento" value={employee.department} />
          <InfoField
            label="Data de Contratação"
            value={employee.hireDate ? format(new Date(employee.hireDate), "dd/MM/yyyy") : undefined}
          />
          <InfoField label="Endereço" value={employee.address} />
          <InfoField label="Contato de Emergência" value={employee.emergencyContact ? `${employee.emergencyContact.name} (${employee.emergencyContact.phone})` : undefined} />
        </CardContent>
      </Card>
      <EditEmployeeModal
        employee={employee}
        open={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
      />
    </>
  );
}