import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { getLogs } from "@/lib/logger";
import { Store } from "@/lib/stores";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Users, Activity, Building, Plus, Edit, Trash2, Settings } from "lucide-react";
import { format } from "date-fns";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StoreFormModal } from "@/components/StoreFormModal";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

// This component will be the content of the "Visão Geral" tab
function StoreOverview() {
  const [selectedStoreId, setSelectedStoreId] = useState<string | undefined>(undefined);
  const { allUsers, stores } = useAuth();
  const allLogs = getLogs();

  const usersInStore = useMemo(() => {
    if (!selectedStoreId) return [];
    return allUsers.filter(u => u.storeIds && u.storeIds.includes(selectedStoreId));
  }, [selectedStoreId, allUsers]);

  const logsForStore = useMemo(() => {
    if (!selectedStoreId) return [];
    const userIdsInStore = new Set(usersInStore.map(u => u.id));
    return allLogs.filter(log => userIdsInStore.has(log.actorId)).slice(0, 50);
  }, [selectedStoreId, usersInStore, allLogs]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Visão Geral da Loja</CardTitle>
        <CardDescription>
          Selecione uma loja para ver detalhes sobre seus usuários e atividades.
        </CardDescription>
        <div className="pt-4">
          <Select onValueChange={setSelectedStoreId} value={selectedStoreId}>
            <SelectTrigger className="w-full md:w-1/3">
              <SelectValue placeholder="Selecione uma loja..." />
            </SelectTrigger>
            <SelectContent>
              {stores.map(store => (
                <SelectItem key={store.id} value={store.id}>
                  {store.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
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
  );
}

// This component will be the content of the "Administração" tab
function StoreAdministration() {
  const { stores, deleteStore } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStore, setEditingStore] = useState<Store | null>(null);

  const handleAddNew = () => {
    setEditingStore(null);
    setIsModalOpen(true);
  };

  const handleEdit = (store: Store) => {
    setEditingStore(store);
    setIsModalOpen(true);
  };

  const handleDelete = (storeId: string) => {
    deleteStore(storeId);
  };

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Administração de Lojas</CardTitle>
            <CardDescription>
              Adicione, edite ou remova as lojas do sistema.
            </CardDescription>
          </div>
          <Button onClick={handleAddNew} className="gap-2">
            <Plus className="w-4 h-4" />
            Adicionar Nova Loja
          </Button>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>CNPJ</TableHead>
                  <TableHead>Telefone</TableHead>
                  <TableHead>Cidade/UF</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stores.length > 0 ? (
                  stores.map((store) => (
                    <TableRow key={store.id}>
                      <TableCell className="font-medium">{store.name}</TableCell>
                      <TableCell>{store.cnpj}</TableCell>
                      <TableCell>{store.phone}</TableCell>
                      <TableCell>{store.address.city}/{store.address.state}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex gap-2 justify-end">
                          <Button variant="outline" size="icon" onClick={() => handleEdit(store)}>
                            <Edit className="w-4 h-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="destructive" size="icon">
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Esta ação não pode ser desfeita. Isso excluirá permanentemente a loja e pode afetar os usuários associados a ela.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDelete(store.id)}>
                                  Sim, Excluir
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                      Nenhuma loja cadastrada.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      <StoreFormModal
        store={editingStore}
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  );
}

export default function StoreManagement() {
  const { user } = useAuth();
  const isCEO = user?.position === 'CEO';

  return (
    <div className="min-h-screen bg-muted/40 p-4 sm:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Building className="w-8 h-8" />
            <div>
              <h1 className="text-2xl font-bold">Painel de Lojas</h1>
              <p className="text-muted-foreground">
                Monitore e administre as lojas do sistema.
              </p>
            </div>
          </div>
          <Button asChild variant="outline" size="sm" className="gap-2">
            <Link to="/dashboard">
              <ArrowLeft className="w-4 h-4" />
              Voltar ao Dashboard
            </Link>
          </Button>
        </div>

        <Tabs defaultValue="overview">
          <TabsList className="grid w-full grid-cols-1 md:w-auto md:grid-cols-2">
            <TabsTrigger value="overview">
              <Activity className="w-4 h-4 mr-2" />
              Visão Geral
            </TabsTrigger>
            {isCEO && (
              <TabsTrigger value="admin">
                <Settings className="w-4 h-4 mr-2" />
                Administração
              </TabsTrigger>
            )}
          </TabsList>
          <TabsContent value="overview" className="mt-6">
            <StoreOverview />
          </TabsContent>
          {isCEO && (
            <TabsContent value="admin" className="mt-6">
              <StoreAdministration />
            </TabsContent>
          )}
        </Tabs>
      </div>
    </div>
  );
}