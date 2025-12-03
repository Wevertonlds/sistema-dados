import { ApprovalHistoryEntry } from "@/types/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { History } from "lucide-react";
import { format } from "date-fns";

interface ApprovalHistoryProps {
  history: ApprovalHistoryEntry[];
}

export function ApprovalHistory({ history }: ApprovalHistoryProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <History className="w-5 h-5" />
          Histórico de Análise
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-48">
          <div className="space-y-4">
            {history.length > 0 ? (
              history.map((entry, index) => (
                <div key={index} className="flex items-start gap-4">
                  <div className="flex flex-col items-center">
                    <div className="w-3 h-3 bg-primary rounded-full mt-1" />
                    {index < history.length - 1 && <div className="w-px h-full bg-border my-1" />}
                  </div>
                  <div className="flex-1 pb-4">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold">{entry.actorName}</p>
                      <Badge variant="secondary">{entry.status.replace("_", " ")}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {format(new Date(entry.timestamp), "dd/MM/yyyy 'às' HH:mm")}
                    </p>
                    {entry.notes && <p className="text-sm mt-2 italic">"{entry.notes}"</p>}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">Nenhum histórico encontrado.</p>
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}