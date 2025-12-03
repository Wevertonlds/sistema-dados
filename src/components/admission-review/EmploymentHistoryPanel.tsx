import { useState } from "react";
import { User } from "@/types/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { History, Plus } from "lucide-react";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { AddHistoryEntryModal } from "@/components/hr/AddHistoryEntryModal";

interface EmploymentHistoryPanelProps {
  user: User;
}

export function EmploymentHistoryPanel({ user }: EmploymentHistoryPanelProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const history = user.employmentHistory || [];

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="flex items-center gap-2 text-lg">
          <History className="w-5 h-5" />
          Histórico de Emprego / Capacitação
        </CardTitle>
        <Button size="sm" onClick={() => setIsModalOpen(true)} className="gap-2">
          <Plus className="w-4 h-4" />
          Adicionar
        </Button>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-64">
          <div className="space-y-4">
            {history.length > 0 ? (
              history.map((entry, index) => (
                <div key={entry.id} className="border-b pb-3 last:border-b-0 last:pb-0">
                  <div className="flex items-start justify-between">
                    <div className="flex flex-col">
                      <p className="font-semibold">{entry.type}</p>
                      <p className="text-sm text-muted-foreground">
                        {format(new Date(entry.date), "dd/MM/yyyy")}
                      </p>
                    </div>
                    <Badge variant="outline" className="text-xs">
                        Registrado por: {user.id === entry.authorId ? "Você" : entry.authorId}
                    </Badge>
                  </div>
                  <p className="text-sm mt-2">{entry.description}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">Nenhum registro de histórico encontrado.</p>
            )}
          </div>
        </ScrollArea>
      </CardContent>
      <AddHistoryEntryModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        userId={user.id}
      />
    </Card>
  );
}