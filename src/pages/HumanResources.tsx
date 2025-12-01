import { useState } from "react";
import { User } from "@/types/auth";
import { useAuth } from "@/contexts/AuthContext";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/resizable";
import { EmployeeList } from "@/components/EmployeeList";
import { EmployeeDetail } from "@/components/EmployeeDetail";
import { Shield } from "lucide-react";

export default function HumanResources() {
  const { allUsers, stores } = useAuth();
  const [selectedEmployee, setSelectedEmployee] = useState<User | null>(null);

  return (
    <div className="h-full flex flex-col">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Recursos Humanos</h1>
        <p className="text-muted-foreground">Gestão completa de colaboradores.</p>
      </div>
      <ResizablePanelGroup direction="horizontal" className="flex-1 rounded-lg border">
        <ResizablePanel defaultSize={30} minSize={25}>
          <EmployeeList
            employees={allUsers}
            stores={stores}
            selectedEmployee={selectedEmployee}
            onSelectEmployee={setSelectedEmployee}
          />
        </ResizablePanel>
        <ResizableHandle withHandle />
        <ResizablePanel defaultSize={70}>
          {selectedEmployee ? (
            <EmployeeDetail employee={selectedEmployee} />
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
              <Shield className="w-16 h-16 mb-4 text-primary/20" />
              <h2 className="text-xl font-semibold">Selecione um Colaborador</h2>
              <p>Escolha um colaborador na lista para ver seus detalhes.</p>
            </div>
          )}
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}