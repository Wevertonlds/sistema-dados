import { useState, useMemo } from "react";
import { User } from "@/types/auth";
import { Store } from "@/lib/stores";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { POSITIONS } from "@/lib/hierarchy";

interface EmployeeListProps {
  employees: User[];
  stores: Store[];
  selectedEmployee: User | null;
  onSelectEmployee: (employee: User) => void;
}

function EmployeeItem({ employee, selectedEmployee, onSelectEmployee }: { employee: User; selectedEmployee: User | null; onSelectEmployee: (employee: User) => void; }) {
  const isSelected = selectedEmployee?.id === employee.id;
  
  return (
    <button
      key={employee.id}
      onClick={() => onSelectEmployee(employee)}
      className={cn(
        "w-full text-left flex flex-col items-start p-2 rounded-md transition-colors",
        "hover:bg-accent hover:text-accent-foreground",
        isSelected && "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground"
      )}
    >
      <span className="font-semibold">{employee.fullName}</span>
      <span className={cn(
        "text-sm",
        isSelected ? "text-primary-foreground/80" : "text-muted-foreground"
      )}>
        {employee.position}
      </span>
    </button>
  );
}

export function EmployeeList({ employees, stores, selectedEmployee, onSelectEmployee }: EmployeeListProps) {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredEmployees = useMemo(() => employees.filter(
    (e) =>
      e.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.position.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (e.department || "").toLowerCase().includes(searchTerm.toLowerCase())
  ), [employees, searchTerm]);

  const employeesByPosition = useMemo(() => {
    const grouped = new Map<string, User[]>();
    filteredEmployees.forEach(emp => {
      if (!grouped.has(emp.position)) {
        grouped.set(emp.position, []);
      }
      grouped.get(emp.position)!.push(emp);
    });
    return grouped;
  }, [filteredEmployees]);

  const employeesByStore = useMemo(() => {
    const grouped = new Map<string, User[]>();
    filteredEmployees.forEach(emp => {
      emp.storeIds?.forEach(storeId => {
        if (!grouped.has(storeId)) {
          grouped.set(storeId, []);
        }
        grouped.get(storeId)!.push(emp);
      });
    });
    return grouped;
  }, [filteredEmployees]);

  const { employeesByDepartment, departmentNames } = useMemo(() => {
    const grouped = new Map<string, User[]>();
    filteredEmployees.forEach(emp => {
      const department = emp.department || "Sem Departamento";
      if (!grouped.has(department)) {
        grouped.set(department, []);
      }
      grouped.get(department)!.push(emp);
    });
    const names = Array.from(grouped.keys()).sort();
    return { employeesByDepartment: grouped, departmentNames: names };
  }, [filteredEmployees]);

  return (
    <div className="flex flex-col h-full bg-muted/40">
      <div className="p-4 border-b">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por nome, cargo, depto..."
            className="pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>
      <Tabs defaultValue="all" className="flex-1 flex flex-col overflow-hidden">
        <div className="px-2 pt-2">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="all">Todos</TabsTrigger>
            <TabsTrigger value="position">Por Cargo</TabsTrigger>
            <TabsTrigger value="store">Por Loja</TabsTrigger>
            <TabsTrigger value="department">Por Depto.</TabsTrigger>
          </TabsList>
        </div>
        <ScrollArea className="flex-1">
          <TabsContent value="all" className="p-2 space-y-1 mt-0">
            {filteredEmployees.map((employee) => (
              <EmployeeItem 
                key={employee.id}
                employee={employee}
                selectedEmployee={selectedEmployee}
                onSelectEmployee={onSelectEmployee}
              />
            ))}
          </TabsContent>
          <TabsContent value="position" className="mt-0">
            <Accordion type="multiple" className="w-full p-2">
              {POSITIONS.map(position => {
                const emps = employeesByPosition.get(position);
                if (!emps || emps.length === 0) return null;
                return (
                  <AccordionItem value={position} key={position}>
                    <AccordionTrigger className="px-2 hover:no-underline">{position} ({emps.length})</AccordionTrigger>
                    <AccordionContent className="pl-4">
                      {emps.map(employee => (
                        <EmployeeItem 
                          key={employee.id}
                          employee={employee}
                          selectedEmployee={selectedEmployee}
                          onSelectEmployee={onSelectEmployee}
                        />
                      ))}
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          </TabsContent>
          <TabsContent value="store" className="mt-0">
            <Accordion type="multiple" className="w-full p-2">
              {stores.map(store => {
                const emps = employeesByStore.get(store.id);
                if (!emps || emps.length === 0) return null;
                return (
                  <AccordionItem value={store.id} key={store.id}>
                    <AccordionTrigger className="px-2 hover:no-underline">{store.name} ({emps.length})</AccordionTrigger>
                    <AccordionContent className="pl-4">
                      {emps.map(employee => (
                        <EmployeeItem 
                          key={employee.id}
                          employee={employee}
                          selectedEmployee={selectedEmployee}
                          onSelectEmployee={onSelectEmployee}
                        />
                      ))}
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          </TabsContent>
          <TabsContent value="department" className="mt-0">
            <Accordion type="multiple" className="w-full p-2">
              {departmentNames.map(department => {
                const emps = employeesByDepartment.get(department);
                if (!emps || emps.length === 0) return null;
                return (
                  <AccordionItem value={department} key={department}>
                    <AccordionTrigger className="px-2 hover:no-underline">{department} ({emps.length})</AccordionTrigger>
                    <AccordionContent className="pl-4">
                      {emps.map(employee => (
                        <EmployeeItem 
                          key={employee.id}
                          employee={employee}
                          selectedEmployee={selectedEmployee}
                          onSelectEmployee={onSelectEmployee}
                        />
                      ))}
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          </TabsContent>
        </ScrollArea>
      </Tabs>
    </div>
  );
}