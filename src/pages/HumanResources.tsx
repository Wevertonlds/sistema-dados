import { useState, useMemo } from "react";
import { User, MembershipStatus } from "@/types/auth";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Search, UserCheck, UserX, FileClock, Users } from "lucide-react";
import { format } from "date-fns";

const statusConfig: Record<MembershipStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline"; icon: React.ElementType }> = {
  PENDENTE: { label: "Pendente", variant: "secondary", icon: FileClock },
  APROVADO: { label: "Aprovado", variant: "default", icon: UserCheck },
  REJEITADO: { label: "Rejeitado", variant: "destructive", icon: UserX },
  REVISAR_DOCUMENTOS: { label: "Revisar Docs", variant: "outline", icon: FileClock },
};

export default function HumanResources() {
  const { allUsers } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState<"all" | MembershipStatus>("all");

  const filteredUsers = useMemo(() => {
    let users = allUsers.filter(
      (u) =>
        u.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (activeTab !== "all") {
      users = users.filter((u) => u.membershipStatus === activeTab);
    }

    return users;
  }, [allUsers, searchTerm, activeTab]);

  const handleAddNewAdmission = () => {
    // No futuro, isso navegará para a página do formulário de admissão.
    alert("Funcionalidade para adicionar nova admissão será implementada na próxima etapa.");
  };

  const handleReviewAdmission = (user: User) => {
    // No futuro, isso navegará para a página de revisão da ficha.
    alert(`Análise da ficha de ${user.fullName} será implementada na próxima etapa.`);
  };

  const TABS: { value: "all" | MembershipStatus; label: string; icon: React.ElementType }[] = [
    { value: "all", label: "Todos", icon: Users },
    { value: "PENDENTE", label: "Pendentes", icon: FileClock },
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
        <Button onClick={handleAddNewAdmission} className="gap-2">
          <Plus className="w-4 h-4" />
          Nova Admissão
        </Button>
      </div>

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
          <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as any)} className="flex-1 flex flex-col">
            <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 h-auto">
              {TABS.map(tab => (
                <TabsTrigger key={tab.value} value={tab.value} className="gap-2">
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>
            <div className="flex-1 mt-4 rounded-md border overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome Completo</TableHead>
                    <TableHead className="hidden sm:table-cell">Email</TableHead>
                    <TableHead className="hidden md:table-cell">Data de Criação</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.length > 0 ? (
                    filteredUsers.map((user) => {
                      const status = user.membershipStatus || "PENDENTE";
                      const config = statusConfig[status];
                      return (
                        <TableRow key={user.id}>
                          <TableCell className="font-medium">{user.fullName}</TableCell>
                          <TableCell className="hidden sm:table-cell">{user.email}</TableCell>
                          <TableCell className="hidden md:table-cell">
                            {format(new Date(user.createdAt), "dd/MM/yyyy")}
                          </TableCell>
                          <TableCell>
                            <Badge variant={config.variant} className="gap-1">
                              <config.icon className="w-3 h-3" />
                              {config.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button variant="outline" size="sm" onClick={() => handleReviewAdmission(user)}>
                              Analisar
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="h-24 text-center">
                        Nenhum associado encontrado.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}