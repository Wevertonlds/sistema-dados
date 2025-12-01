import { User } from "@/types/auth";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { User as UserIcon, FileText, History } from "lucide-react";
import { EmployeeProfileTab } from "./EmployeeProfileTab";
import { EmployeeDocumentsTab } from "./EmployeeDocumentsTab";
import { EmployeeHistoryTab } from "./EmployeeHistoryTab";

interface EmployeeDetailProps {
  employee: User;
}

export function EmployeeDetail({ employee }: EmployeeDetailProps) {
  return (
    <div className="p-6 h-full">
      <Tabs defaultValue="profile" className="h-full flex flex-col">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="profile">
            <UserIcon className="w-4 h-4 mr-2" />
            Perfil
          </TabsTrigger>
          <TabsTrigger value="documents">
            <FileText className="w-4 h-4 mr-2" />
            Documentos
          </TabsTrigger>
          <TabsTrigger value="history">
            <History className="w-4 h-4 mr-2" />
            Histórico Funcional
          </TabsTrigger>
        </TabsList>
        <TabsContent value="profile" className="flex-1 mt-6">
          <EmployeeProfileTab employee={employee} />
        </TabsContent>
        <TabsContent value="documents" className="flex-1 mt-6">
          <EmployeeDocumentsTab employee={employee} />
        </TabsContent>
        <TabsContent value="history" className="flex-1 mt-6">
          <EmployeeHistoryTab employee={employee} />
        </TabsContent>
      </Tabs>
    </div>
  );
}