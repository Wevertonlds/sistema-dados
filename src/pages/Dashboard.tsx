import { useEffect, useState, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";
import { useChat } from "@/contexts/ChatContext";
import { AccessRequestModal } from "@/components/AccessRequestModal";
import { EditProfileModal } from "@/components/EditProfileModal";
import { ApprovalPanel } from "@/components/ApprovalPanel";
import { MyRequestsPanel } from "@/components/MyRequestsPanel";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Shield, CheckCircle2, Clock, Search, Users, Store, UserPlus, User } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Pagination, PaginationContent, PaginationItem, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { getHierarchyByPosition, MODULES } from "@/lib/hierarchy";
import { ModuleKey } from "@/types/auth";
import { formatPosition, cn } from "@/lib/utils";
// InitiateAdmissionModal e o estado isInitiateModalOpen foram removidos

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, isAuthenticated, allUsers, pendingRequests, deletionRequests, requestsToConfirm, stores, allRequests } = useAuth();
  const { settings } = useSettings();
  const { getPresenceStatus } = useChat();
  const [showAccessModal, setShowAccessModal] = useState(false);
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 8;
  
  // Verifica se o usuário tem alguma solicitação de acesso pendente
  const hasPendingRequest = useMemo(() => {
      return allRequests.some(req => req.userId === user?.id && req.status === 'pending');
  }, [allRequests, user]);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/");
      return;
    }

    // Abre o modal de acesso se o usuário precisar de aprovação E AINDA NÃO TIVER UMA SOLICITAÇÃO PENDENTE
    if (user?.needsApproval && !hasPendingRequest) {
      setShowAccessModal(true);
    }
  }, [isAuthenticated, navigate, user, hasPendingRequest]);

  // Se o usuário não estiver autenticado, o ProtectedLayout já redireciona, mas garantimos aqui.
  if (!user) return null;

  // --- KPI Calculations ---
  const activeUsers = useMemo(() => allUsers.filter(u => u.isActive), [allUsers]);
  const totalActiveUsers = activeUsers.length;

  const onlineUsersCount = useMemo(() => {
    // Se o usuário atual não estiver pronto, evitamos o cálculo
    if (!user) return 0; 
    return activeUsers.filter(u => getPresenceStatus(u.id) === 'online').length;
  }, [activeUsers, getPresenceStatus, user]);

  const totalPendingAccess = pendingRequests.length;
  
  const totalPendingDeletionCEO = user.position === 'CEO' ? deletionRequests.length : 0;
  
  // Requester confirmation (if not CEO but can delete users)
  const totalPendingDeletionConfirm = user.canDeleteUsers && user.position !== 'CEO' ? requestsToConfirm.length : 0;
  
  const totalPendingRequests = totalPendingAccess + totalPendingDeletionCEO + totalPendingDeletionConfirm;
  // ------------------------

  // O Dashboard é sempre visível, então filtramos apenas os módulos gerenciáveis
  const modulesToShow = useMemo(() => {
    return Object.keys(user.approvedModules || {}) as ModuleKey[];
  }, [user]);

  const filteredModules = useMemo(() => {
    if (!searchTerm) {
      return modulesToShow;
    }
    return modulesToShow.filter(key => {
      const module = MODULES[key];
      if (!module) return false;
      return module.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
             module.description.toLowerCase().includes(searchTerm.toLowerCase());
    });
  }, [modulesToShow, searchTerm]);

  const hasVisibleModules = modulesToShow.length > 0;
  const totalPages = Math.ceil(filteredModules.length / ITEMS_PER_PAGE);

  const paginatedModules = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    return filteredModules.slice(startIndex, endIndex);
  }, [filteredModules, currentPage]);


  const userHierarchy = getHierarchyByPosition(user.position);
  const canApprove = user.canApproveUpToLevel ? user.canApproveUpToLevel > 0 : userHierarchy.canApproveUpToLevel > 0;
  
  // Apenas CEO e DIRETOR podem iniciar admissão (simulando RH)
  const canInitiateAdmission = user.position === 'CEO' || user.position === 'DIRETOR';
  
  const isCEO = user.position === 'CEO';

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold">Dashboard</h1>
            <p className="text-muted-foreground truncate">Bem-vindo, {user.fullName}.</p>
        </div>
        <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowEditProfileModal(true)}
              className="gap-2"
            >
              <User className="w-4 h-4" />
              <span className="hidden md:inline">Editar Perfil</span>
            </Button>
            {user.position !== 'CEO' && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAccessModal(true)}
                  className="gap-2"
                  // Desabilita o botão se já houver uma solicitação pendente
                  disabled={hasPendingRequest} 
                >
                  <Plus className="w-4 h-4" />
                  <span className="hidden md:inline">Solicitar Acesso</span>
                </Button>
            )}
        </div>
      </div>
      <div className="grid gap-8 mt-6">
        
        {/* --- KPI CARDS SECTION --- */}
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            
            {/* KPI 1: Colaboradores Ativos */}
            <Link to="/management" className="block hover:shadow-lg transition-shadow">
                <Card className="h-full">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Colaboradores Ativos
                        </CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{totalActiveUsers}</div>
                        <p className="text-xs text-muted-foreground mt-1">
                            {onlineUsersCount} online agora
                        </p>
                    </CardContent>
                </Card>
            </Link>

            {/* KPI 2: Solicitações Pendentes */}
            {(canApprove || isCEO) ? (
                <a href="#approval-panel" className="block hover:shadow-lg transition-shadow">
                    <Card className="h-full">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">
                                Solicitações Pendentes
                            </CardTitle>
                            <Clock className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className={cn("text-2xl font-bold", totalPendingRequests > 0 ? "text-warning" : "text-foreground")}>{totalPendingRequests}</div>
                            <div className="text-xs text-muted-foreground mt-1 space-y-1">
                                {totalPendingAccess > 0 && (
                                    <p>{totalPendingAccess} de Acesso</p>
                                )}
                                {totalPendingDeletionCEO > 0 && (
                                    <p>{totalPendingDeletionCEO} de Exclusão (CEO)</p>
                                )}
                                {totalPendingDeletionConfirm > 0 && (
                                    <p>{totalPendingDeletionConfirm} de Exclusão (Confirmação)</p>
                                )}
                                {totalPendingRequests === 0 && <p>Nenhuma pendência</p>}
                            </div>
                        </CardContent>
                    </Card>
                </a>
            ) : (
                <Card className="h-full">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Solicitações Pendentes
                        </CardTitle>
                        <Clock className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className={cn("text-2xl font-bold", totalPendingRequests > 0 ? "text-warning" : "text-foreground")}>{totalPendingRequests}</div>
                        <div className="text-xs text-muted-foreground mt-1 space-y-1">
                            <p>Nenhuma pendência de aprovação</p>
                        </div>
                    </CardContent>
                </Card>
            )}
            
            {/* KPI 3: Lojas Cadastradas */}
            {isCEO ? (
                <Link to="/store-management" className="block hover:shadow-lg transition-shadow">
                    <Card className="h-full">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">
                                Lojas Cadastradas
                            </CardTitle>
                            <Store className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stores.length}</div>
                            <p className="text-xs text-muted-foreground mt-1">
                                {stores.length > 0 ? stores[0].name : 'Nenhuma loja'}
                            </p>
                        </CardContent>
                    </Card>
                </Link>
            ) : (
                <Card className="h-full">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Lojas Cadastradas
                        </CardTitle>
                        <Store className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stores.length}</div>
                        <p className="text-xs text-muted-foreground mt-1">
                            {stores.length > 0 ? stores[0].name : 'Nenhuma loja'}
                        </p>
                    </CardContent>
                </Card>
            )}
            
            {/* KPI 4: Nível Hierárquico */}
            <Card className="h-full">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                        Nível Hierárquico
                    </CardTitle>
                    <Shield className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{formatPosition(user.position)}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                        Nível {user.hierarchyLevel}
                    </p>
                </CardContent>
            </Card>
        </div>
        {/* --- END KPI CARDS SECTION --- */}

        {/* Condição para exibir o aviso de pendência */}
        {(user.needsApproval || hasPendingRequest) && (
          <Card className="border-warning bg-warning/5">
            <CardHeader>
              <div className="flex items-center gap-3">
                <Clock className="w-6 h-6 text-warning" />
                <div>
                  <CardTitle className="text-warning">
                    {hasPendingRequest ? "Solicitação Pendente" : "Aguardando Aprovação Inicial"}
                  </CardTitle>
                  <CardDescription>
                    {hasPendingRequest 
                        ? "Sua solicitação de acesso está em análise. Acompanhe o status abaixo."
                        : "Você ainda não tem permissões aprovadas. Clique no botão 'Solicitar Acesso' para começar."
                    }
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
          </Card>
        )}

        {/* Approval Panel */}
        {canApprove && (
          <>
            <div id="approval-panel">
                <ApprovalPanel />
            </div>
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

          {hasVisibleModules ? (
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
                        <Button
                          variant="outline"
                          className="w-full mt-4"
                          size="sm"
                          onClick={() => navigate(`/${moduleKey}`)}
                        >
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
                <Button onClick={() => setShowAccessModal(true)} className="gap-2" disabled={hasPendingRequest}>
                  <Plus className="w-4 h-4" />
                  Solicitar Acesso Agora
                </Button>
              </CardContent>
            </Card>
          )}
        </section>
      </div>

      <AccessRequestModal
        open={showAccessModal}
        onClose={() => setShowAccessModal(false)}
      />
      <EditProfileModal
        open={showEditProfileModal}
        onClose={() => setShowEditProfileModal(false)}
      />
    </>
  );
}