import { useState } from "react";
import { User } from "@/types/auth";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmployeeListProps {
  employees: User[];
  selectedEmployee: User | null;
  onSelectEmployee: (employee: User) => void;
}

export function EmployeeList({ employees, selectedEmployee, onSelectEmployee }: EmployeeListProps) {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredEmployees = employees.filter(
    (e) =>
      e.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.position.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full bg-muted/40">
      <div className="p-4 border-b">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por nome ou cargo..."
            className="pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>
      <ScrollArea className="flex-1">
        <nav className="p-2 space-y-1">
          {filteredEmployees.map((employee) => (
            <button
              key={employee.id}
              onClick={() => onSelectEmployee(employee)}
              className={cn(
                "w-full text-left flex flex-col items-start p-2 rounded-md transition-colors",
                "hover:bg-accent hover:text-accent-foreground",
                selectedEmployee?.id === employee.id && "bg-accent text-accent-foreground"
              )}
            >
              <span className="font-semibold">{employee.fullName}</span>
              <span className="text-sm text-muted-foreground">{employee.position}</span>
            </button>
          ))}
        </nav>
      </ScrollArea>
    </div>
  );
}