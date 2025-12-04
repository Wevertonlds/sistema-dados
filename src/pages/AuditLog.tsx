import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { getLogs } from "@/lib/logger";
import { LogEntry } from "@/types/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";

export default function AuditLog() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<LogEntry[]>([]);

  useEffect(() => {
    setLogs(getLogs());
  }, []);

  // Verifica se o usuário tem acesso ao módulo de Log de Auditoria
  const hasAccess = user?.approvedModules.audit_log;

  if (!hasAccess) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted p-4">
        <div className="text-center">
          <h1 className="mb-4 text-2xl font-bold">Acesso Negado</h1>
          <p className="mb-4 text-muted-foreground">
            Você não tem permissão para acessar o Log de Auditoria.
          </p>
          <Button asChild>
            <Link to="/dashboard">Voltar ao Dashboard</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Log de Auditoria</h1>
        <p className="text-muted-foreground">
          Registro de todas as ações importantes realizadas no sistema.
        </p>
      </div>
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <FileText className="w-6 h-6" />
            <div>
              <CardTitle>Registros do Sistema</CardTitle>
              <CardDescription>
                Acompanhe as atividades dos usuários.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Desktop View */}
          <div className="rounded-md border overflow-x-auto hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="whitespace-nowrap">Data</TableHead>
                  <TableHead>Usuário</TableHead>
                  <TableHead>Ação</TableHead>
                  <TableHead>Detalhes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.length > 0 ? (
                  logs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="whitespace-nowrap">
                        {format(new Date(log.timestamp), "dd/MM/yyyy HH:mm:ss")}
                      </TableCell>
                      <TableCell>{log.actorName}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{log.action}</Badge>
                      </TableCell>
                      <TableCell>
                        <pre className="text-xs bg-muted p-2 rounded-md overflow-x-auto max-w-xs md:max-w-md lg:max-w-lg">
                          {JSON.stringify(log.details, null, 2)}
                        </pre>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center">
                      Nenhum log encontrado.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {/* Mobile View */}
          <div className="space-y-4 md:hidden">
            {logs.length > 0 ? (
              logs.map((log) => (
                <Card key={log.id}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <CardTitle className="text-base">{log.actorName}</CardTitle>
                      <Badge variant="secondary">{log.action}</Badge>
                    </div>
                    <CardDescription>{format(new Date(log.timestamp), "dd/MM/yyyy HH:mm:ss")}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <pre className="text-xs bg-muted p-2 rounded-md overflow-x-auto">
                      {JSON.stringify(log.details, null, 2)}
                    </pre>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="text-center py-10 text-muted-foreground">
                Nenhum log encontrado.
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </>
  );
}