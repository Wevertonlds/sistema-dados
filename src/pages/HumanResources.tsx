import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { User, MembershipStatus } from "@/types/auth";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Search, UserCheck, UserX, FileClock, Users, GraduationCap, Key } from "lucide-react";
import { format } from "date-fns";
import { TrainingAdministrationPanel } from "@/components/hr/TrainingAdministrationPanel";
import { InviteCodeModal } from "@/components/hr/InviteCodeModal";
import { InitiateAdmissionModal } from "@/components/hr/InitiateAdmissionModal"; // Importando o novo modal

const statusConfig: Record<MembershipStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline"; icon: React.ElementType }> = {
  PENDENTE: { label: "Pendente", variant: "secondary", icon: FileClock },
  APROVADO: { label: "Aprovado", variant: "default", icon: UserCheck },
  REJEITADO: { label: "Rejeitado", variant: "destructive", icon: UserX },
  REVISAR_DOCUMENTOS: { label: "Revisar Docs", variant: "outline", icon: FileClock },
};

export default function HumanResources() {
  const { allUsers, user: currentUser } = useAuth();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState<"admissions" | "training">("admissions");
  const [activeAdmissionTab, setActiveAdmissionTab] = useState<"all" | MembershipStatus>("all");
  
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [userToInvite, setUserToInvite] = useState<User | null>(null);
  const [isInitiateModalOpen, setIsInitiateModalOpen] = useState(false); // Estado para o novo modal

  const isCEO = currentUser?.position === 'CEO';

  const filteredUsers = useMemo(() => {
    let users = allUsers.filter(
      (u) =>
        u.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Filtra apenas usuários que estão no fluxo de admissão (têm membershipStatus)
    users = users.filter(u => u.membershipStatus);

    if (activeTab !== "admissions") {
      // Se estiver na aba de treinamento, não filtramos por status de admissão
      return users;
    }

    return users;
  }, [allUsers, searchTerm, activeTab]);

  const admissionsByStatus = useMemo(() => {
    return {
      all: filteredUsers,
      PENDENTE: filteredUsers.filter(u => u.membershipStatus === 'PENDENTE'),
      APROVADO: filteredUsers.filter(u => u.membershipStatus === 'APROVADO'),
      REJEITADO: filteredUsers.filter(u => u.membershipStatus === 'REJEITADO'),
      REVISAR_DOCUMENTOS: filteredUsers.filter(u => u.membershipStatus === 'REVISAR_DOCUMENTOS'),
    };
  }, [filteredUsers]);

  const handleReviewAdmission = (user: User) => {
    navigate(`/hr/review/${user.id}`);
  };
  
  const handleGenerateInvite = (user: User) => {
    setUserToInvite(user);
    setIsInviteModalOpen(true);
  };

  const ADMISSION_TABS: { value: "all" | MembershipStatus; label: string; icon: React.ElementType }[] = [
    { value: "all", label: "Todos", icon: Users },
    { value: "PENDENTE", label: "Pendentes", icon: FileClock },
    { value: "REVISAR_DOCUMENTOS", label: "Revisão", icon: FileClock },
    { value: "APROVADO", label: "Aprovados", icon: UserCheck },
    { value: "REJEITADO", label: "Rejeitados", icon: UserX },
  ];

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Gestão de Associados</h1>
          <p className="text-muted-foreground">Analise, aprove ou rejeite novas admissões.</p>
        </div>
        <Button onClick={() => setIsInitiateModalOpen(true)} className="gap-2">
          <Plus className="w-4 h-4" />
          Nova Admissão
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as any)} className="flex-1 flex flex-col">
        <TabsList className="grid w-full grid-cols-2 md:w-auto md:grid-cols-3 h-auto">
          <TabsTrigger value="admissions" className="gap-2">
            <Users className="w-4 h-4" />
            Fichas de Admissão
          </TabsTrigger>
          {isCEO && (
            <TabsTrigger value="training" className="gap-2">
              <GraduationCap className="w-4 h-4" />
              Gestão de Treinamentos
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="admissions" className="flex-1 flex flex-col mt-4">
          <Card className="flex-1 flex flex-col">
            <CardHeader>
              <div className="flex flex-col md:flex-row justify-between gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar por nome ou email..."
                    className="pl-8"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col">
              <Tabs value={activeAdmissionTab} onValueChange={(v) => setActiveAdmissionTab(v as "all" | MembershipStatus)} className="flex-1 flex flex-col">
                <TabsList className="grid w-full grid-cols-2 sm:grid-cols-5 h-auto">
                  {ADMISSION_TABS.map(tab => (
                    <TabsTrigger key={tab.value} value={tab.value} className="gap-2">
                      <tab.icon className="w-4 h-4" />
                      {tab.label} ({admissionsByStatus[tab.value as keyof typeof admissionsByStatus].length})
                    </TabsTrigger>
                  ))}
                </TabsList>
                <div className="flex-1 mt-4 rounded-md border overflow-auto">
                  <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-[200px]">Nome Completo</TableHead>
                            <TableHead className="w-[200px] hidden sm:table-cell">Email</TableHead>
                            <TableHead className="w-[120px] hidden md:table-cell">Data de Criação</TableHead>
                            <TableHead className="w-[120px]">Status</TableHead>
                            <TableHead className="w-[100px] text-right">Ações</TableHead>
                          </TableRow>
                        </TableHeader>
                        {/* Renderiza o TableBody dentro de cada TabsContent */}
                        {ADMISSION_TABS.map(tab => (
                            <TabsContent key={tab.value} value={tab.value} className="mt-0">
                                <TableBody>
                                    {admissionsByStatus[tab.value as keyof typeof admissionsByStatus].length > 0 ? (
                                        admissionsByStatus[tab.value as keyof typeof admissionsByStatus].map((user) => {
                                            const status = user.membershipStatus || "PENDENTE";
                                            const config = statusConfig[status];
                                            return (
                                                <TableRow key={user.id}>
                                                    {/* Nome Completo */}
                                                    <TableCell className="font-medium">{user.fullName}</TableCell>
                                                    
                                                    {/* Email (Visível a partir de sm) */}
                                                    <TableCell className="hidden sm:table-cell">{user.email}</TableCell>
                                                    
                                                    {/* Data de Criação (Visível a partir de md) */}
                                                    <TableCell className="hidden md:table-cell">
                                                        {format(new Date(user.createdAt), "dd/MM/yyyy")}
                                                    </TableCell>
                                                    
                                                    {/* Status */}
                                                    <TableCell>
                                                        <Badge variant={config.variant} className="gap-1">
                                                            <config.icon className="w-3 h-3" />
                                                            {config.label}
                                                        </Badge>
                                                    </TableCell>
                                                    
                                                    {/* Ações */}
                                                    <TableCell className="text-right">
                                                        <div className="flex justify-end gap-2">
                                                            {status === 'PENDENTE' && (
                                                                <Button variant="outline" size="icon" onClick={() => handleGenerateInvite(user)} title="Gerar Código de Convite">
                                                                    <Key className="w-4 h-4" />
                                                                </Button>
                                                            )}
                                                            <Button variant="outline" size="sm" onClick={() => handleReviewAdmission(user)}>
                                                                Analisar
                                                            </Button>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })
                                    ) : (
                                        <TableRow>
                                            <TableCell colSpan={5} className="h-24 text-center">
                                                Nenhuma ficha encontrada com este status.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </TabsContent>
                        ))}
                      </Table>
                </div>
              </Tabs>
            </CardContent>
          </Card>
        </TabsContent>

        {isCEO && (
          <TabsContent value="training" className="mt-4">
            <TrainingAdministrationPanel />
          </TabsContent>
        )}
      </Tabs>
      
      <InviteCodeModal
        open={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
        targetUser={userToInvite}
      />
      
      <InitiateAdmissionModal
        open={isInitiateModalOpen}
        onClose={() => setIsInitiateModalOpen(false)}
      />
    </div>
  );
}