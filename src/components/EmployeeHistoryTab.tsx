import { useState } from "react";
import { User } from "@/types/auth";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { AddHistoryEntryModal } from "./AddHistoryEntryModal";
import { Badge } from "./ui/badge";

interface EmployeeHistoryTabProps {
  employee: User;
}

export function EmployeeHistoryTab({ employee }: EmployeeHistoryTabProps) {
  const { allUsers } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const history = employee.employmentHistory || [];

  const findAuthorName = (authorId: string) => {
    return allUsers.find(u => u.id === authorId)?.fullName || "Sistema";
  };

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Histórico Funcional</CardTitle>
            <CardDescription>Linha do tempo de eventos importantes do colaborador.</CardDescription>
          </div>
          <Button onClick={() => setIsModalOpen(true)} className="gap-2">
            <Plus className="w-4 h-4" />
            Adicionar Registro
          </Button>
        </CardHeader>
        <CardContent>
          <div className="relative pl-6 before:absolute before:left-6 before:top-0 before:h-full before:w-px before:bg-border">
            {history.length > 0 ? (
              history.map((entry, index) => (
                <div key={entry.id} className="relative pl-8 pb-8">
                  <div className="absolute -left-1.5 top-1 flex h-3 w-3 items-center justify-center rounded-full bg-primary">
                    <div className="h-1.5 w-1.5 rounded-full bg-primary-foreground" />
                  </div>
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-semibold">{entry.type}</p>
                      <p className="text-sm text-muted-foreground">
                        {format(new Date(entry.date), "dd 'de' MMMM, yyyy", { locale: ptBR })} por {findAuthorName(entry.authorId)}
                      </p>
                    </div>
                    <Badge variant="secondary">{entry.type}</Badge>
                  </div>
                  <p className="mt-2 text-sm">{entry.description}</p>
                </div>
              ))
            ) : (
              <div className="text-center py-10 text-muted-foreground">
                <p>Nenhum evento registrado no histórico.</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
      <AddHistoryEntryModal
        employee={employee}
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  );
}