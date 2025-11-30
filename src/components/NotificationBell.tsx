import { Bell } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getLogs } from "@/lib/logger";
import { LogEntry } from "@/types/auth";
import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ScrollArea } from "./ui/scroll-area";
import { Separator } from "@/components/ui/separator";

interface NotificationBellProps {
  pendingCount: number;
}

export function NotificationBell({ pendingCount }: NotificationBellProps) {
  const [logs, setLogs] = useState<LogEntry[]>([]);

  const handleOpenChange = (open: boolean) => {
    if (open) {
      setLogs(getLogs().slice(0, 10)); // Get latest 10 logs
    }
  };

  return (
    <Popover onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="icon" className="relative shrink-0">
          <Bell className="h-4 w-4" />
          {pendingCount > 0 && (
            <Badge className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center rounded-full">
              {pendingCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-96">
        <div className="space-y-2">
          <h4 className="font-medium leading-none">Notificações</h4>
          <p className="text-sm text-muted-foreground">
            Últimas 10 atividades no sistema.
          </p>
        </div>
        <Separator className="my-4" />
        <ScrollArea className="h-[300px]">
          <div className="grid gap-2">
            {logs.length > 0 ? (
              logs.map((log) => (
                <div key={log.id} className="grid grid-cols-[25px_1fr] items-start pb-4 last:pb-0">
                  <span className="flex h-2 w-2 translate-y-1 rounded-full bg-primary" />
                  <div className="grid gap-1">
                    <p className="text-sm font-medium leading-snug">
                      <span className="font-bold">{log.actorName}</span> {log.action.replace(/_/g, ' ').toLowerCase()}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(log.timestamp), { addSuffix: true, locale: ptBR })}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">Nenhuma atividade recente.</p>
            )}
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}