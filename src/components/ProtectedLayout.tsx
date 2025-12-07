import { useState, useEffect } from "react";
import { Outlet, Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";
import { useChat } from "@/contexts/ChatContext";
import { useSidebar } from "@/contexts/SidebarContext"; // Importando o hook
import { Sidebar } from "./Sidebar";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Menu, LogOut, Shield, Gauge, Folder, Users, Settings, Store, Package, FileText, Cog, GraduationCap, Briefcase } from "lucide-react";
import { ChatButton } from "./ChatButton";
import { StartChatModal } from "./StartChatModal";
import { cn, formatPosition } from "@/lib/utils";

// Helper component for mobile navigation links
const MobileNavLink = ({ to, icon: Icon, children, onLinkClick }: { to: string; icon: React.ElementType; children: React.ReactNode; onLinkClick: () => void }) => {
  const location = useLocation();
  const isActive = location.pathname === to;

  return (
    <Link
      to={to}
      onClick={onLinkClick}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:bg-muted hover:text-foreground",
        isActive && "dyad-active-link"
      )}
    >
      <Icon className="h-5 w-5 shrink-0" />
      {children}
    </Link>
  );
};

export function ProtectedLayout() {
  const navigate = useNavigate();
  const { user, isAuthenticated, logout, pendingRequests, deletionRequests, requestsToConfirm } = useAuth();
  const { settings } = useSettings();
  const { isCollapsed } = useSidebar(); // Usando o estado de recolhimento
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/");
    }
  }, [isAuthenticated, navigate]);

  const handleLinkClick = () => {
    setIsSheetOpen(false);
  };
  
  const handleLogout = async () => {
      await logout();
      navigate("/"); // Redireciona explicitamente após o logout
      handleLinkClick(); // Fecha o sheet mobile
  };

  if (!user) return null;

  const isCEO = user.position === 'CEO';
  const canManage = user.hierarchyLevel <= 2;
  
  // Módulos de Conteúdo
  const canAccessDocumentation = user.approvedModules.documentation;
  const canAccessHR = user.approvedModules.hr;

  // Calculate total pending count for NotificationBell (now only for requests)
  const totalPendingAccess = pendingRequests.length;
  const totalPendingDeletionCEO = isCEO ? deletionRequests.length : 0;
  const totalPendingDeletionConfirm = user?.canDeleteUsers && !isCEO ? requestsToConfirm.length : 0;
  const totalPendingCount = totalPendingAccess + totalPendingDeletionCEO + totalPendingDeletionConfirm;

  return (
    <div className="flex min-h-screen w-full">
      <Sidebar />
      <div 
        className={cn(
          "flex flex-col flex-1 min-w-0 transition-all duration-300",
          // Adiciona margem esquerda para compensar a sidebar, mas apenas em telas > md
          "md:ml-0", 
          // Se a sidebar estiver recolhida, o conteúdo não precisa de margem extra, pois a sidebar é shrink-0
        )}
      >
        <header className="flex h-14 items-center gap-4 border-b bg-background px-4 lg:h-[60px] lg:px-6 sticky top-0 z-30">
          <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="shrink-0 md:hidden">
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle navigation menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex flex-col p-0 w-64 sm:w-72">
              <div className="flex h-16 items-center border-b px-4 bg-muted/40">
                <div className="flex items-center gap-3 w-full">
                  {settings.mascotUrl ? (
                    <img src={settings.mascotUrl} alt="Mascote" className="h-10 w-10 rounded-full object-cover shrink-0" />
                  ) : (
                    <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center shrink-0">
                      <Shield className="w-6 h-6 text-primary-foreground" />
                    </div>
                  )}
                  <div className="flex-1 overflow-hidden">
                    <p className="text-sm font-semibold whitespace-nowrap overflow-hidden text-ellipsis">{user.fullName}</p>
                    <p className="text-xs text-muted-foreground">{formatPosition(user.position)}</p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={handleLogout} className="shrink-0">
                    <LogOut className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              <nav className="grid gap-1 text-lg font-medium mt-4 p-4">
                <MobileNavLink to="/dashboard" icon={Gauge} onLinkClick={handleLinkClick}>Dashboard</MobileNavLink>
                
                {/* Módulos de Conteúdo (Visíveis apenas se não for CEO E tiver permissão) */}
                {!isCEO && canAccessDocumentation && <MobileNavLink to="/documentation" icon={Folder} onLinkClick={handleLinkClick}>Documentação</MobileNavLink>}
                
                {/* Módulo de RH (Visível apenas se não for CEO E tiver permissão) */}
                {!isCEO && canAccessHR && <MobileNavLink to="/hr" icon={Briefcase} onLinkClick={handleLinkClick}>Recursos Humanos</MobileNavLink>}
                
                {/* Módulos de Gerenciamento (Visíveis para CEO/DIRETOR) */}
                {canManage && <MobileNavLink to="/management" icon={Settings} onLinkClick={handleLinkClick}>Gerenciamento</MobileNavLink>}
                
                {/* Módulos de Configuração (Visíveis apenas para CEO) */}
                {isCEO && (
                  <>
                    <MobileNavLink to="/store-management" icon={Store} onLinkClick={handleLinkClick}>Lojas</MobileNavLink>
                    <MobileNavLink to="/module-management" icon={Package} onLinkClick={handleLinkClick}>Módulos</MobileNavLink>
                    <MobileNavLink to="/system-settings" icon={Cog} onLinkClick={handleLinkClick}>Configurações</MobileNavLink>
                  </>
                )}
              </nav>
              <div className="mt-auto border-t p-4 bg-muted/40">
                <div className="flex items-center gap-2 font-semibold text-sm text-muted-foreground">
                  <Shield className="h-5 w-5 text-primary" />
                  <span className="">{settings.systemName}</span>
                </div>
              </div>
            </SheetContent>
          </Sheet>
          <div className="w-full flex-1">
            {/* Espaço para busca global, se necessário */}
          </div>
          <div className="flex items-center gap-2">
            {user.canUseChat && <StartChatModal />}
            {user.canUseChat && <ChatButton />}
            {/* NotificationBell removido */}
          </div>
        </header>
        <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6 bg-muted/40">
          <Outlet />
        </main>
      </div>
    </div>
  );
}