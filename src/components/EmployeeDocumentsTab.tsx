import { User } from "@/types/auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Upload, FolderPlus } from "lucide-react";

interface EmployeeDocumentsTabProps {
  employee: User;
}

export function EmployeeDocumentsTab({ employee }: EmployeeDocumentsTabProps) {
  // Lógica para criar/buscar a pasta pessoal do funcionário e listar os arquivos irá aqui.
  // Por enquanto, é um placeholder funcional.

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Documentos de {employee.fullName}</CardTitle>
          <CardDescription>
            Gerencie os arquivos e documentos do colaborador.
          </CardDescription>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <FolderPlus className="w-4 h-4 mr-2" />
            Nova Pasta
          </Button>
          <Button>
            <Upload className="w-4 h-4 mr-2" />
            Carregar Arquivo
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col items-center justify-center h-64 border-2 border-dashed rounded-lg">
          <p className="text-muted-foreground">
            A área de gerenciamento de documentos está em desenvolvimento.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}