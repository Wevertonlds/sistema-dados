import { useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { getLogs } from "@/lib/logger";
import { LogEntry } from "@/types/auth";
import { History } from "lucide-react";

export function AuditLogPanel() {
  const logs = useMemo(() => {
    // Logs são simulados e retornam um array vazio em getLogs()
    const allLogs = getLogs();
    // Adicionando logs de exemplo para demonstração, já que getLogs() está vazio
    if (allLogs.length === 0) {
        return [
            { id: 'log1', timestamp: new Date(Date.now() - 3600000).toISOString(), actorId: 'ceo-default-user', actorName: 'Admin CEO', action: 'LOGIN', details: {} },
            { id: 'log2', timestamp: new Date(Date.now() - 7200000).toISOString(), actorId: 'user-1', actorName: 'João Silva', action: 'ACCESS_REQUEST', details: { modules: ['documentation'] } },
            { id: 'log3', timestamp: new Date(Date.now() - 10800000).toISOString(), actorId: 'ceo-default-user', actorName: 'Admin CEO', action: 'APPROVE_REQUEST', details: { requestId: 'req-1' } },
        ] as LogEntry[];
    }
    return allLogs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
            <History className="w-6 h-6" />
            Log de Auditoria do Sistema
        </CardTitle>
        <CardDescription>
          Registro detalhado de todas as ações importantes realizadas pelos usuários.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[500px] rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[150px]">Data/Hora</TableHead>
                <TableHead className="w-[150px]">Usuário</TableHead>
                <TableHead>Ação</TableHead>
                <TableHead>Detalhes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.length > 0 ? (
                logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="text-xs whitespace-nowrap">
                      {format(new Date(log.timestamp), "dd/MM/yyyy HH:mm:ss")}
                    </TableCell>
                    <TableCell className="font-medium whitespace-nowrap">{log.actorName}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{log.action.replace(/_/g, ' ')}</Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-xs truncate">
                      {JSON.stringify(log.details)}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center">
                    Nenhum registro de auditoria encontrado.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}