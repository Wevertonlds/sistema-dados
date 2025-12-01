import { useEffect, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Sidebar } from "./Sidebar";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import {
  Menu,
  Shield,
  Gauge,
  Settings,
  Store,
  Package,
  FileText,
  Cog,
  LogOut,
  Folder,
  Users,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useSettings } from "@/contexts/SettingsContext";
import { StartChatModal } from "./StartChatModal";
import { ChatButton } from "./ChatButton";
import { NotificationBell } from "./NotificationBell";
import { getHierarchyByPosition } from "@/lib/hierarchy";

const MobileNavLink = ({ to, icon: Icon, children, onLinkClick }: { to: string; icon: React.ElementType; children: React.ReactNode; onLinkClick: () => void }) => {
  const location = useLocation();
  const isActive = location.pathname === to;

  return (
    <Link
      to={to}
      onClick={onLinkClick}
      className={cn(
        "mx-[-0.65rem] flex items-center gap-4 rounded-xl px-3 py-2 text-muted-foreground hover:text-foreground",
        isActive && "bg-muted text-foreground"
      )}
    >
      <Icon className="h-5 w-5" />
      {children}
    </Link>
  );
};

export function ProtectedLayout() {
  const { isAuthenticated, user, logout, pendingRequests, allUsers, deletionRequests } = useAuth();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/");
    }
  }, [isAuthenticated, navigate]);

  if (!user) {
    return null; // or a loading spinner
  }

  const canManage = user.hierarchyLevel <= 2;
  const canManageModules = user.canManageModules;
  const canAccessDocumentation = user.approvedModules.documentation;
  const canAccessHR = user.approvedModules.hr;
  const requestsToApprove = pendingRequests.filter(request => {
    const requester = allUsers.find(u => u.id === request.userId);
    if (!requester) return false;
    const requesterHierarchy = getHierarchyByPosition(requester.position);
    return requesterHierarchy.level <= (user.canApproveUpToLevel ?? getHierarchyByPosition(user.position).canApproveUpToLevel);
  });
  const pendingAccessCount = requestsToApprove.length;
  const pendingDeletionCount = user.position === 'CEO' ? deletionRequests.length : 0;
  const totalPendingCount = pendingAccessCount + pendingDeletionCount;

  const handleLinkClick = () => setIsSheetOpen(false);

  return (
    <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
      <Sidebar />
      <div className="flex flex-col">
        <header className="flex h-14 items-center gap-4 border-b bg-muted/40 px-4 lg:h-[60px] lg:px-6">
          <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="shrink-0 md:hidden">
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle navigation menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex flex-col">
              <div className="flex h-14 items-center border-b px-4 -mx-6">
                <div className="flex items-center gap-3 w-full">
                  {settings.mascotUrl ? (
                    <img src={settings.mascotUrl} alt="Mascote" className="h-9 w-9 rounded-full object-cover" />
                  ) : (
                    <div className="w-9 h-9 bg-primary rounded-full flex items-center justify-center shrink-0">
                      <Shield className="w-5 h-5 text-primary-foreground" />
                    </div>
                  )}
                  <div className="flex-1">
                    <p className="text-sm font-semibold">{user.fullName}</p>
                    <p className="text-xs text-muted-foreground">{user.position}</p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => { logout(); handleLinkClick(); }}>
                    <LogOut className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              <nav className="grid gap-2 text-lg font-medium mt-4">
                <MobileNavLink to="/dashboard" icon={Gauge} onLinkClick={handleLinkClick}>Dashboard</MobileNavLink>
                {canAccessDocumentation && <MobileNavLink to="/documentation" icon={Folder} onLinkClick={handleLinkClick}>Documentação</MobileNavLink>}
                {canAccessHR && <MobileNavLink to="/hr" icon={Users} onLinkClick={handleLinkClick}>Recursos Humanos</MobileNavLink>}
                {canManage && <MobileNavLink to="/management" icon={Settings} onLinkClick={handleLinkClick}>Gerenciamento</MobileNavLink>}
                {canManage && <MobileNavLink to="/store-management" icon={Store} onLinkClick={handleLinkClick}>Lojas</MobileNavLink>}
                {canManageModules && <MobileNavLink to="/module-management" icon={Package} onLinkClick={handleLinkClick}>Módulos</MobileNavLink>}
                <MobileNavLink to="/audit-log" icon={FileText} onLinkClick={handleLinkClick}>Logs de Auditoria</MobileNavLink>
                {user.position === 'CEO' && <MobileNavLink to="/system-settings" icon={Cog} onLinkClick={handleLinkClick}>Configurações</MobileNavLink>}
              </nav>
              <div className="mt-auto border-t pt-4">
                <div className="flex items-center gap-2 font-semibold text-sm text-muted-foreground">
                  <Shield className="h-5 w-5 text-primary" />
                  <span className="">{settings.systemName}</span>
                </div>
              </div>
            </SheetContent>
          </Sheet>
          <div className="w-full flex-1">
            {/* Pode adicionar um campo de busca global aqui se quiser */}
          </div>
          <div className="flex items-center gap-2">
            {user.canUseChat && <StartChatModal />}
            {user.canUseChat && <ChatButton />}
            {user.canViewSystemLogs && <NotificationBell pendingCount={totalPendingCount} />}
          </div>
        </header>
        <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6 bg-muted/40">
          <Outlet />
        </main>
      </div>
    </div>
  );
}