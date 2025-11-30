import { useEffect, useState, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";
import { AccessRequestModal } from "@/components/AccessRequestModal";
import { EditProfileModal } from "@/components/EditProfileModal";
import { ApprovalPanel } from "@/components/ApprovalPanel";
import { MyRequestsPanel } from "@/components/MyRequestsPanel";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LogOut, Plus, Shield, CheckCircle2, Clock, Edit, FileText, Settings, Search, Store, Cog, MessageSquarePlus, Package } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { NotificationBell } from "@/components/NotificationBell";
import { Input } from "@/components/ui/input";
import { Pagination, PaginationContent, PaginationItem, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { ChatButton } from "@/components/ChatButton";
import { StartChatModal } from "@/components/StartChatModal";
import { getHierarchyByPosition, MODULES } from "@/lib/hierarchy";
import { ModuleKey } from "@/types/auth";

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, isAuthenticated, logout, pendingRequests, allUsers, deletionRequests } = useAuth();
  const { settings } = useSettings();
  const [showAccessModal, setShowAccessModal] = useState(false);
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 8;

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/");
      return;
    }

    if (user?.needsApproval) {
      setShowAccessModal(true);
    }
  }, [isAuthenticated, navigate, user]);

  const approvedModuleKeys = useMemo(() => Object.keys(user?.approvedModules || {}) as ModuleKey[], [user]);

  const filteredModules = useMemo(() => {
    if (!searchTerm) {
      return approvedModuleKeys;
    }
    return approvedModuleKeys.filter(key => {
      const module = MODULES[key];
      if (!module) return false;
      return module.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
             module.description.toLowerCase().includes(searchTerm.toLowerCase());
    });
  }, [approvedModuleKeys, searchTerm]);

  const totalPages = Math.ceil(filteredModules.length / ITEMS_PER_PAGE);

  const paginatedModules = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    return filteredModules.slice(startIndex, endIndex);
  }, [filteredModules, currentPage]);


  if (!user) return null;

  const hasApprovedModules = approvedModuleKeys.length > 0;

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const userHierarchy = getHierarchyByPosition(user.position);
  const canApprove = user.canApproveUpToLevel ? user.canApproveUpToLevel > 0 : userHierarchy.canApproveUpToLevel > 0;
  const canManage = user.hierarchyLevel <= 2; // CEO and DIRETOR
  const canManageModules = user.canManageModules;

  const requestsToApprove = pendingRequests.filter(request => {
    const requester = allUsers.find(u => u.id === request.userId);
    if (!requester) return false;
    const requesterHierarchy = getHierarchyByPosition(requester.position);
    return requesterHierarchy.level <= (user.canApproveUpToLevel ?? userHierarchy.canApproveUpToLevel);
  });

  const pendingAccessCount = requestsToApprove.length;
  const pendingDeletionCount = user.position === 'CEO' ? deletionRequests.length : 0;
  const totalPendingCount = pendingAccessCount + pendingDeletionCount;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              {settings.mascotUrl ? (
                <img 
                  src={settings.mascotUrl} 
                  alt="Mascote" 
                  className="h-14 w-14 rounded-full object-cover"
                />
              ) : (
                <div className="w-14 h-14 bg-primary rounded-lg flex items-center justify-center shrink-0">
                  <Shield className="w-8 h-8 text-primary-foreground" />
                </div>
              )}
              <div>
                <h1 className="text-xl font-bold text-foreground">
                  {user.fullName}
                </h1>
                <p className="text-sm text-muted-foreground">
                  {user.position} • Nível {user.hierarchyLevel}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap justify-end w-full sm:w-auto">
              {user.canUseChat && <StartChatModal />}
              {user.canUseChat && <ChatButton />}
              {user.canViewSystemLogs && <NotificationBell pendingCount={totalPendingCount} />}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowEditProfileModal(true)}
                className="gap-2"
              >
                <Edit className="w-4 h-4" />
                <span className="hidden md:inline">Editar Perfil</span>
              </Button>
              {user.position !== 'CEO' && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAccessModal(true)}
                  className="gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span className="hidden md:inline">Solicitar Acesso</span>
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="gap-2"
              >
                <LogOut className="w-4 h-4" />
                Sair
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {user.needsApproval && (
          <Card className="mb-8 border-warning bg-warning/5">
            <CardHeader>
              <div className="flex items-center gap-3">
                <Clock className="w-6 h-6 text-warning" />
                <div>
                  <CardTitle className="text-warning">Aguardando Aprovação</CardTitle>
                  <CardDescription>
                    Você ainda não tem permissões aprovadas. Clique no botão "Solicitar Acesso" para começar.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
          </Card>
        )}

        <div className="grid gap-8">
          {/* Approval Panel */}
          {canApprove && (
            <>
              <ApprovalPanel />
              <Separator />
            </>
          )}

          {/* My Requests Panel */}
          <MyRequestsPanel />
          <Separator />

          {/* Módulos Aprovados */}
          <section>
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6 gap-4">
              <div>
                <h2 className="text-2xl font-bold text-foreground">
                  Módulos Ativos
                </h2>
                <p className="text-muted-foreground">
                  Módulos e permissões que você pode acessar
                </p>
              </div>
              <div className="relative w-full md:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar módulos..."
                  className="pl-9"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                />
              </div>
            </div>

            {hasApprovedModules ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {paginatedModules.map((moduleKey) => {
                    const module = MODULES[moduleKey];
                    if (!module) return null;
                    const permissions = user.approvedModules[moduleKey] || [];
                    
                    return (
                      <Card
                        key={moduleKey}
                        className="hover:shadow-lg transition-shadow border-l-4 border-l-primary flex flex-col"
                      >
                        <CardHeader>
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <CardTitle className="text-lg flex items-center gap-2">
                                <CheckCircle2 className="w-5 h-5 text-success" />
                                {module.name}
                              </CardTitle>
                              <CardDescription className="mt-2">
                                {module.description}
                              </CardDescription>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="flex-grow flex flex-col justify-between">
                          <div>
                            <p className="text-sm font-medium mb-2">Suas Permissões:</p>
                            <div className="flex flex-wrap gap-1">
                              {permissions.map(p => <Badge key={p} variant="secondary">{p}</Badge>)}
                            </div>
                          </div>
                          <Button variant="outline" className="w-full mt-4" size="sm">
                            Acessar Módulo
                          </Button>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
                {totalPages > 1 && (
                  <div className="mt-8 flex justify-center">
                    <Pagination>
                      <PaginationContent>
                        <PaginationItem>
                          <PaginationPrevious
                            href="#"
                            onClick={(e) => {
                              e.preventDefault();
                              setCurrentPage(p => Math.max(1, p - 1));
                            }}
                            className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                          />
                        </PaginationItem>
                        <PaginationItem>
                          <span className="text-sm font-medium px-4">
                            Página {currentPage} de {totalPages}
                          </span>
                        </PaginationItem>
                        <PaginationItem>
                          <PaginationNext
                            href="#"
                            onClick={(e) => {
                              e.preventDefault();
                              setCurrentPage(p => Math.min(totalPages, p + 1));
                            }}
                            className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
                          />
                        </PaginationItem>
                      </PaginationContent>
                    </Pagination>
                  </div>
                )}
              </>
            ) : (
              <Card className="border-dashed">
                <CardContent className="flex flex-col items-center justify-center py-12">
                  {settings.mascotUrl ? (
                    <img
                      src={settings.mascotUrl}
                      alt="Mascote do Sistema"
                      className="mb-4 object-contain transition-all"
                      style={{ width: `${settings.mascotWidth}px`, height: `${settings.mascotHeight}px` }}
                    />
                  ) : (
                    <div className="w-16 h-16 bg-primary rounded-lg flex items-center justify-center mb-4">
                      <Shield className="w-10 h-10 text-primary-foreground" />
                    </div>
                  )}
                  <h3 className="text-lg font-semibold mb-2">
                    Nenhum módulo ativo
                  </h3>
                  <p className="text-muted-foreground text-center mb-4">
                    Solicite acesso aos módulos que você precisa para começar a trabalhar
                  </p>
                  <Button onClick={() => setShowAccessModal(true)} className="gap-2">
                    <Plus className="w-4 h-4" />
                    Solicitar Acesso Agora
                  </Button>
                </CardContent>
              </Card>
            )}
          </section>

          <Separator />

          {/* Informações do Sistema */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-6">
              Informações do Sistema
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Nível Hierárquico
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold text-primary">
                    {user.hierarchyLevel}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    De 8 níveis
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Status da Conta
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Badge
                    variant={user.isActive ? "default" : "destructive"}
                    className="text-base px-3 py-1"
                  >
                    {user.isActive ? "Ativa" : "Inativa"}
                  </Badge>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Email
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm font-medium break-all">{user.email}</p>
                </CardContent>
              </Card>
            </div>
          </section>

          <Separator />

          {/* Ações e Painéis */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-6">
              Ações e Painéis
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {user.position === 'CEO' && (
                <Link to="/system-settings" className="block">
                  <Card className="h-full hover:bg-muted/50 transition-colors">
                    <CardHeader className="flex flex-row items-center gap-4">
                      <Cog className="w-8 h-8 text-primary shrink-0" />
                      <div>
                        <CardTitle>Configurações do Sistema</CardTitle>
                        <CardDescription>Personalize a aparência e o comportamento.</CardDescription>
                      </div>
                    </CardHeader>
                  </Card>
                </Link>
              )}
              {canManage && (
                <Link to="/management" className="block">
                  <Card className="h-full hover:bg-muted/50 transition-colors">
                    <CardHeader className="flex flex-row items-center gap-4">
                      <Settings className="w-8 h-8 text-primary shrink-0" />
                      <div>
                        <CardTitle>Painel de Gerenciamento</CardTitle>
                        <CardDescription>Gerencie usuários e solicitações.</CardDescription>
                      </div>
                    </CardHeader>
                  </Card>
                </Link>
              )}
              {canManage && (
                <Link to="/store-management" className="block">
                  <Card className="h-full hover:bg-muted/50 transition-colors">
                    <CardHeader className="flex flex-row items-center gap-4">
                      <Store className="w-8 h-8 text-primary shrink-0" />
                      <div>
                        <CardTitle>Painel de Lojas</CardTitle>
                        <CardDescription>Administre as lojas e suas atividades.</CardDescription>
                      </div>
                    </CardHeader>
                  </Card>
                </Link>
              )}
              {canManageModules && (
                <Link to="/module-management" className="block">
                  <Card className="h-full hover:bg-muted/50 transition-colors">
                    <CardHeader className="flex flex-row items-center gap-4">
                      <Package className="w-8 h-8 text-primary shrink-0" />
                      <div>
                        <CardTitle>Painel de Módulos</CardTitle>
                        <CardDescription>Visualize os módulos do sistema.</CardDescription>
                      </div>
                    </CardHeader>
                  </Card>
                </Link>
              )}
              <Link to="/audit-log" className="block">
                <Card className="h-full hover:bg-muted/50 transition-colors">
                  <CardHeader className="flex flex-row items-center gap-4">
                    <FileText className="w-8 h-8 text-primary shrink-0" />
                    <div>
                      <CardTitle>Ver Logs de Auditoria</CardTitle>
                      <CardDescription>Acompanhe todas as ações no sistema.</CardDescription>
                    </div>
                  </CardHeader>
                </Card>
              </Link>
            </div>
          </section>
        </div>
      </main>

      <AccessRequestModal
        open={showAccessModal}
        onClose={() => setShowAccessModal(false)}
      />
      <EditProfileModal
        open={showEditProfileModal}
        onClose={() => setShowEditProfileModal(false)}
      />
    </div>
  );
}