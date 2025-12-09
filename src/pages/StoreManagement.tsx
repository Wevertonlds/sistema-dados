import { useState, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { getLogs, LogEntry } from "@/lib/logger"; // Importando LogEntry
import { Store } from "@/lib/stores";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Users, Activity, Plus, Edit, Trash2, Settings, MapPin, Phone, Mail, Building2, Clock } from "lucide-react";
import { format } from "date-fns";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StoreFormModal } from "@/components/StoreFormModal";
import { OperatingHoursModal } from "@/components/OperatingHoursModal";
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

// Mapeamento de ações para rótulos amigáveis
const ACTION_LABELS: Record<string, string> = {
    LOGIN: "Login no Sistema",
    LOGOUT: "Logout do Sistema",
    SEND_CHAT_MESSAGE: "Enviou Mensagem no Chat",
    UPLOAD_FILE: "Carregou Arquivo",
    CREATE_FOLDER: "Criou Pasta",
    RENAME_ITEM: "Renomeou Item",
    MOVE_TO_TRASH: "Moveu para Lixeira",
    DELETE_PERMANENTLY: "Excluiu Permanentemente",
    RESTORE_ITEM: "Restaurou Item",
    ACCESS_REQUEST: "Solicitou Acesso a Módulo",
    UPDATE_PROFILE: "Atualizou Perfil",
    UPDATE_USER: "Editou Usuário",
    // Adicione mais ações conforme necessário
};

// This component will be the content of the "Visão Geral" tab
function StoreOverview() {
  const [selectedStoreId, setSelectedStoreId] = useState<string | undefined>(undefined);
  const { allUsers, stores } = useAuth();
  
  // Carrega todos os logs
  const allLogs = useMemo(() => getLogs(), []);

  const usersInStore = useMemo(() => {
    if (!selectedStoreId) return [];
    return allUsers.filter(u => u.storeIds && u.storeIds.includes(selectedStoreId));
  }, [selectedStoreId, allUsers]);

  const logsForStore = useMemo(() => {
    if (!selectedStoreId) return [];
    const userIdsInStore = new Set(usersInStore.map(u => u.id));
    
    // Filtra logs onde o ator pertence à loja selecionada
    return allLogs
        .filter(log => userIdsInStore.has(log.actorId))
        .slice(0, 50); // Limita aos 50 mais recentes
  }, [selectedStoreId, usersInStore, allLogs]);
  
  const getActionLabel = (action: string, details: LogEntry['details']) => {
      let label = ACTION_LABELS[action] || action;
      
      if (action === 'UPLOAD_FILE' && details.fileName) {
          label += `: ${details.fileName}`;
      } else if (action === 'CREATE_FOLDER' && details.folderName) {
          label += `: ${details.folderName}`;
      } else if (action === 'SEND_CHAT_MESSAGE' && details.recipient) {
          label += ` para ${details.recipient}`;
      } else if (action === 'RENAME_ITEM' && details.oldName && details.newName) {
          label += `: ${details.oldName} -> ${details.newName}`;
      }
      
      return label;
  };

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
              <div className="rounded-md border hidden md:block">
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
              <div className="space-y-4 md:hidden">
                {usersInStore.length > 0 ? (
                  usersInStore.map(user => (
                    <Card key={user.id}>
                      <CardHeader>
                        <div className="flex justify-between items-start">
                          <CardTitle className="text-base">{user.fullName}</CardTitle>
                          <Badge variant={user.isActive ? "default" : "destructive"}>{user.isActive ? "Ativo" : "Inativo"}</Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="text-sm space-y-1">
                        <p><span className="font-medium">Email:</span> {user.email}</p>
                        <p><span className="font-medium">Cargo:</span> {user.position}</p>
                      </CardContent>
                    </Card>
                  ))
                ) : (
                  <p className="text-center py-10 text-muted-foreground">Nenhum usuário encontrado.</p>
                )}
              </div>
            </div>

            {/* Activity Log Section */}
            <div>
              <h3 className="text-xl font-semibold flex items-center gap-2 mb-4">
                <Activity className="w-5 h-5" />
                Atividade Recente na Loja
              </h3>
              <ScrollArea className="h-[400px] rounded-md border">
                <div className="hidden md:block">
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
                            <TableCell className="whitespace-nowrap">
                              {format(new Date(log.timestamp), "dd/MM/yyyy HH:mm")}
                            </TableCell>
                            <TableCell className="whitespace-nowrap">{log.actorName}</TableCell>
                            <TableCell>
                              <Badge variant="secondary" className="whitespace-normal h-auto py-1">
                                {getActionLabel(log.action, log.details)}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={3} className="h-24 text-center">
                            Nenhuma atividade recente registrada.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
                <div className="space-y-2 p-2 md:hidden">
                  {logsForStore.length > 0 ? (
                    logsForStore.map(log => (
                      <div key={log.id} className="p-2 border-b text-sm">
                        <div className="flex justify-between items-center">
                          <span className="font-medium">{log.actorName}</span>
                          <Badge variant="secondary" className="whitespace-normal h-auto py-1 max-w-[60%] text-right">
                            {getActionLabel(log.action, log.details)}
                          </Badge>
                        </div>
                        <p className="text-muted-foreground text-xs mt-1">{format(new Date(log.timestamp), "dd/MM/yyyy HH:mm")}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-center py-10 text-muted-foreground">Nenhuma atividade recente.</p>
                  )}
                </div>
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
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isHoursModalOpen, setIsHoursModalOpen] = useState(false);
  const [editingStore, setEditingStore] = useState<Store | null>(null);

  const handleAddNew = () => {
    setEditingStore(null);
    setIsFormModalOpen(true);
  };

  const handleEdit = (store: Store) => {
    setEditingStore(store);
    setIsFormModalOpen(true);
  };
  
  const handleEditHours = (store: Store) => {
    setEditingStore(store);
    setIsHoursModalOpen(true);
  };

  const handleDelete = (storeId: string) => {
    deleteStore(storeId);
  };

  return (
    <>
      <Card>
        <CardHeader className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <CardTitle>Administração de Lojas</CardTitle>
            <CardDescription>
              Adicione, edite ou remova as lojas do sistema.
            </CardDescription>
          </div>
          <Button onClick={handleAddNew} className="gap-2 w-full md:w-auto">
            <Plus className="w-4 h-4" />
            Adicionar Nova Loja
          </Button>
        </CardHeader>
        <CardContent>
          {/* Desktop View */}
          <div className="rounded-md border hidden md:block">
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
                          <Button variant="outline" size="icon" onClick={() => handleEditHours(store)} title="Editar Horários">
                            <Clock className="w-4 h-4" />
                          </Button>
                          <Button variant="outline" size="icon" onClick={() => handleEdit(store)} title="Editar Detalhes">
                            <Edit className="w-4 h-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="destructive" size="icon" title="Excluir Loja">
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
          {/* Mobile View */}
          <div className="space-y-4 md:hidden">
            {stores.length > 0 ? (
              stores.map((store) => (
                <Card key={store.id}>
                  <CardHeader>
                    <CardTitle className="text-base">{store.name}</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm space-y-2">
                    <div className="flex items-center gap-2"><Building2 className="w-4 h-4 text-muted-foreground" /><span>{store.cnpj}</span></div>
                    <div className="flex items-center gap-2"><Phone className="w-4 h-4 text-muted-foreground" /><span>{store.phone}</span></div>
                    <div className="flex items-center gap-2"><MapPin className="w-4 h-4 text-muted-foreground" /><span>{store.address.city}/{store.address.state}</span></div>
                  </CardContent>
                  <CardFooter className="flex justify-end gap-2">
                    <Button variant="outline" size="icon" onClick={() => handleEditHours(store)} title="Editar Horários">
                        <Clock className="w-4 h-4" />
                    </Button>
                    <Button variant="outline" size="icon" onClick={() => handleEdit(store)} title="Editar Detalhes">
                      <Edit className="w-4 h-4" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="icon" title="Excluir Loja">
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
                  </CardFooter>
                </Card>
              ))
            ) : (
              <p className="text-center py-10 text-muted-foreground">Nenhuma loja cadastrada.</p>
            )}
          </div>
        </CardContent>
      </Card>
      <StoreFormModal
        store={editingStore}
        open={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
      />
      <OperatingHoursModal
        store={editingStore}
        open={isHoursModalOpen}
        onClose={() => setIsHoursModalOpen(false)}
      />
    </>
  );
}

export default function StoreManagement() {
  const { user } = useAuth();
  const isCEO = user?.position === 'CEO';

  if (!isCEO) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted p-4">
        <div className="text-center">
          <h1 className="mb-4 text-2xl font-bold">Acesso Negado</h1>
          <p className="mb-4 text-muted-foreground">
            Você não tem permissão para acessar esta página.
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Gerenciamento de Lojas</h1>
        <p className="text-muted-foreground">Gerencie a infraestrutura de lojas do sistema.</p>
      </div>
      <Tabs defaultValue="overview">
        <TabsList className="grid w-full grid-cols-1 md:w-auto md:grid-cols-2">
          <TabsTrigger value="overview">
            <Activity className="w-4 h-4 mr-2" />
            Visão Geral
          </TabsTrigger>
          <TabsTrigger value="admin">
            <Settings className="w-4 h-4 mr-2" />
            Administração
          </TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="mt-6">
          <StoreOverview />
        </TabsContent>
        <TabsContent value="admin" className="mt-6">
          <StoreAdministration />
        </TabsContent>
      </Tabs>
    </>
  );
}