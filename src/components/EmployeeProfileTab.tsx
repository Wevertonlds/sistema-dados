import { useState } from "react";
import { User } from "@/types/auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Edit, CheckCircle, XCircle } from "lucide-react";
import { format } from "date-fns";
import { EditEmployeeModal } from "./EditEmployeeModal";
import { Separator } from "./ui/separator";

interface EmployeeProfileTabProps {
  employee: User;
}

function InfoField({ label, value, children }: { label: string; value?: string | number | null; children?: React.ReactNode }) {
  return (
    <div>
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      {children ? children : <p className="text-base">{value || "Não informado"}</p>}
    </div>
  );
}

export function EmployeeProfileTab({ employee }: EmployeeProfileTabProps) {
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const formattedAddress = employee.address
    ? `${employee.address.street}, ${employee.address.number} - ${employee.address.neighborhood}, ${employee.address.city} - ${employee.address.state}, CEP: ${employee.address.cep}`
    : "Não informado";

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-start justify-between">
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
        <CardContent className="space-y-6">
          {/* Seção Profissional */}
          <section>
            <h3 className="text-lg font-medium mb-4">Informações Profissionais</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <InfoField label="Email" value={employee.email} />
              <InfoField label="Telefone" value={employee.phone} />
              <InfoField label="Departamento" value={employee.department} />
              <InfoField
                label="Data de Contratação"
                value={employee.hireDate ? format(new Date(employee.hireDate), "dd/MM/yyyy") : undefined}
              />
              <InfoField 
                label="Salário" 
                value={employee.salary ? `R$ ${employee.salary.toFixed(2).replace('.', ',')}` : undefined} 
              />
              <InfoField label="Carga Horária" value={employee.workload} />
            </div>
          </section>

          <Separator />

          {/* Seção Endereço */}
          <section>
            <h3 className="text-lg font-medium mb-4">Endereço</h3>
            <InfoField label="Endereço Completo" value={formattedAddress} />
          </section>

          <Separator />

          {/* Seção Saúde */}
          <section>
            <h3 className="text-lg font-medium mb-4">Informações de Saúde</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <InfoField label="Doença Crônica?">
                <div className="flex items-center gap-2">
                  {employee.healthInfo?.hasChronicDisease ? <CheckCircle className="w-5 h-5 text-success" /> : <XCircle className="w-5 h-5 text-muted-foreground" />}
                  <span>{employee.healthInfo?.hasChronicDisease ? `Sim: ${employee.healthInfo.diseaseDescription || 'Não especificado'}` : "Não"}</span>
                </div>
              </InfoField>
              <InfoField label="PCD?">
                <div className="flex items-center gap-2">
                  {employee.healthInfo?.isPcd ? <CheckCircle className="w-5 h-5 text-success" /> : <XCircle className="w-5 h-5 text-muted-foreground" />}
                  <span>{employee.healthInfo?.isPcd ? `Sim: ${employee.healthInfo.pcdDescription || 'Não especificado'}` : "Não"}</span>
                </div>
              </InfoField>
            </div>
          </section>
          
          <Separator />

          {/* Seção Contato de Emergência */}
          <section>
            <h3 className="text-lg font-medium mb-4">Contato de Emergência</h3>
            <InfoField label="Nome" value={employee.emergencyContact?.name} />
            <InfoField label="Telefone" value={employee.emergencyContact?.phone} />
          </section>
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