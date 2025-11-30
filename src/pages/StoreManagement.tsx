import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { getLogs } from "@/lib/logger";
import { STORES } from "@/lib/stores";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Users, Activity, Building } from "lucide-react";
import { format } from "date-fns";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function StoreManagement() {
  const [selectedStoreId, setSelectedStoreId] = useState<string | undefined>(undefined);
  const { allUsers } = useAuth();
  const allLogs = getLogs();

  const usersInStore = useMemo(() => {
    if (!selectedStoreId) return [];
    return allUsers.filter(u => u.storeIds && u.storeIds.includes(selectedStoreId));
  }, [selectedStoreId, allUsers]);

  const logsForStore = useMemo(() => {
    if (!selectedStoreId) return [];
    const userIdsInStore = new Set(usersInStore.map(u => u.id));
    return allLogs.filter(log => userIdsInStore.has(log.actorId)).slice(0, 50); // Limit to last 50 logs for performance
  }, [selectedStoreId, usersInStore, allLogs]);

  return (
    <div className="min-h-screen bg-muted/40 p-4 sm:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <Button asChild variant="outline" size="sm" className="gap-2">
            <Link to="/dashboard">
              <ArrowLeft className="w-4 h-4" />
              Voltar ao Dashboard
            </Link>
          </Button>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3 mb-4">
              <Building className="w-6 h-6" />
              <div>
                <CardTitle className="text-2xl">Gestão de Lojas</CardTitle>
                <CardDescription>
                  Selecione uma loja para ver detalhes sobre seus usuários e atividades.
                </CardDescription>
              </div>
            </div>
            <Select onValueChange={setSelectedStoreId} value={selectedStoreId}>
              <SelectTrigger className="w-full md:w-1/3">
                <SelectValue placeholder="Selecione uma loja..." />
              </SelectTrigger>
              <SelectContent>
                {STORES.map(store => (
                  <SelectItem key={store.id} value={store.id}>
                    {store.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardHeader>
          <CardContent>
            {!selectedStoreId ? (
              <div className="text-center py-20 text-muted-foreground">
                <p>Por favor, selecione uma loja para começar.</p>
              </div>
            ) : (
              <div className="space-y-8">
                {/* Users Section */}
                <div>
                  <h3 className="text-xl font-semibold flex items-center gap-2 mb-4">
                    <Users className="w-5 h-5" />
                    Usuários da Loja
                  </h3>
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Nome</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead>Cargo</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {usersInStore.length > 0 ? (
                          usersInStore.map(user => (
                            <TableRow key={user.id}>
                              <TableCell>{user.fullName}</TableCell>
                              <TableCell>{user.email}</TableCell>
                              <TableCell>{user.position}</TableCell>
                              <TableCell>
                                <Badge variant={user.isActive ? "default" : "destructive"}>
                                  {user.isActive ? "Ativo" : "Inativo"}
                                </Badge>
                              </TableCell>
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell colSpan={4} className="h-24 text-center">
                              Nenhum usuário encontrado para esta loja.
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </div>

                {/* Activity Log Section */}
                <div>
                  <h3 className="text-xl font-semibold flex items-center gap-2 mb-4">
                    <Activity className="w-5 h-5" />
                    Atividade Recente na Loja
                  </h3>
                  <ScrollArea className="h-[400px] rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Data</TableHead>
                          <TableHead>Usuário</TableHead>
                          <TableHead>Ação</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {logsForStore.length > 0 ? (
                          logsForStore.map(log => (
                            <TableRow key={log.id}>
                              <TableCell>
                                {format(new Date(log.timestamp), "dd/MM/yyyy HH:mm")}
                              </TableCell>
                              <TableCell>{log.actorName}</TableCell>
                              <TableCell>
                                <Badge variant="secondary">{log.action}</Badge>
                              </TableCell>
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell colSpan={3} className="h-24 text-center">
                              Nenhuma atividade recente registrada para esta loja.
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </ScrollArea>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}