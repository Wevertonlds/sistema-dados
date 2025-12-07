import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";
import { useSidebar } from "@/contexts/SidebarContext";
import { cn, formatPosition } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Cog,
  Gauge,
  LogOut,
  Package,
  Settings,
  Shield,
  Store,
  Folder,
  Briefcase, 
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const NavLink = ({ to, icon: Icon, children }: { to: string; icon: React.ElementType; children: React.ReactNode }) => {
  const location = useLocation();
  const { isCollapsed } = useSidebar();
  const isActive = location.pathname === to;

  const linkContent = (
    <Link
      to={to}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all hover:bg-muted hover:text-foreground",
        isActive && "dyad-active-link",
        isCollapsed && "justify-center"
      )}
    >
      <Icon className="h-4 w-4 shrink-0" />
      {!isCollapsed && children}
    </Link>
  );

  if (isCollapsed) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
        <TooltipContent side="right">{children}</TooltipContent>
      </Tooltip>
    );
  }

  return linkContent;
};

export function Sidebar() {
  const { user, logout } = useAuth();
  const { settings } = useSettings();
  const { isCollapsed, toggleCollapse } = useSidebar();
  const navigate = useNavigate(); // Adicionando useNavigate

  if (!user) return null;

  const isCEO = user.position === 'CEO';
  const canManage = user.hierarchyLevel <= 2;
  
  // Módulos de Conteúdo
  const canAccessDocumentation = user.approvedModules.documentation;
  const canAccessHR = user.approvedModules.hr;
  
  const handleLogout = async () => {
      await logout();
      navigate("/"); // Redireciona explicitamente após o logout
  };

  const MascoteOrAvatar = (
    settings.mascotUrl ? (
      <img 
        src={settings.mascotUrl} 
        alt="Mascote" 
        className={cn("h-10 w-10 rounded-full object-cover shrink-0", isCollapsed && "h-8 w-8")}
      />
    ) : (
      <div className={cn("w-10 h-10 bg-primary rounded-full flex items-center justify-center shrink-0", isCollapsed && "w-8 h-8")}>
        <Shield className={cn("w-6 h-6 text-primary-foreground", isCollapsed && "w-4 h-4")} />
      </div>
    )
  );

  return (
    <div 
      className={cn(
        "hidden md:flex flex-col border-r bg-background shrink-0 transition-all duration-300",
        isCollapsed ? "w-[60px]" : "w-[200px] lg:w-[240px]"
      )}
    >
      <div className="flex h-full max-h-screen flex-col gap-2">
        {/* Header do Perfil e Botão de Recolhimento */}
        <div 
          className={cn(
            "flex h-14 lg:h-[60px] items-center border-b px-4 bg-muted/40 transition-all duration-300",
            isCollapsed && "justify-center px-2"
          )}
        >
          <div className={cn("flex items-center gap-3 w-full", isCollapsed && "justify-center")}>
            
            {/* Mascote/Avatar (Botão de Toggle quando recolhido) */}
            {isCollapsed ? (
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={toggleCollapse} 
                            className="h-10 w-10 p-0 rounded-full"
                        >
                            {MascoteOrAvatar}
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent side="right">Expandir Menu</TooltipContent>
                </Tooltip>
            ) : (
                <>
                    {MascoteOrAvatar}
                    {/* Nome e Cargo */}
                    <div className="flex-1 overflow-hidden">
                        <p className="text-sm font-semibold whitespace-nowrap overflow-hidden text-ellipsis">{user.fullName}</p>
                        <p className="text-xs text-muted-foreground">{formatPosition(user.position)}</p>
                    </div>
                    {/* Botão de Recolhimento/Expansão no Header (Visível apenas quando expandido) */}
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={toggleCollapse} 
                      className="shrink-0"
                    >
                      <PanelLeftClose className="w-4 h-4" />
                    </Button>
                </>
            )}
          </div>
        </div>
        
        {/* Navegação */}
        <div className="flex-1 overflow-y-auto">
          <nav className={cn("grid items-start text-sm font-medium gap-1 py-4", isCollapsed ? "px-1" : "px-2 lg:px-4")}>
            <NavLink to="/dashboard" icon={Gauge}>
              Dashboard
            </NavLink>
            
            {/* Módulos de Conteúdo (Visível apenas se NÃO for CEO) */}
            {!isCEO && canAccessDocumentation && (
              <NavLink to="/documentation" icon={Folder}>
                Documentação
              </NavLink>
            )}
            
            {!isCEO && canAccessHR && (
              <NavLink to="/hr" icon={Briefcase}>
                Recursos Humanos
              </NavLink>
            )}
            
            {/* Módulos de Gerenciamento */}
            {canManage && (
              <NavLink to="/management" icon={Settings}>
                Gerenciamento
              </NavLink>
            )}
            
            {/* Módulos de Configuração (Visíveis apenas para CEO) */}
            {isCEO && (
              <>
                <NavLink to="/store-management" icon={Store}>
                  Lojas
                </NavLink>
                <NavLink to="/module-management" icon={Package}>
                  Módulos
                </NavLink>
                <NavLink to="/system-settings" icon={Cog}>
                  Configurações
                </NavLink>
              </>
            )}
          </nav>
        </div>
        
        {/* Rodapé do Sistema e Botão de Logout */}
        <div className={cn("mt-auto p-4 border-t bg-muted/40 transition-all duration-300", isCollapsed && "p-2")}>
          <div className={cn("flex items-center gap-2 font-semibold text-sm text-muted-foreground", isCollapsed && "justify-center")}>
            <Shield className="h-5 w-5 text-primary shrink-0" />
            {!isCollapsed && <span className="truncate">{settings.systemName}</span>}
          </div>
          <div className={cn("pt-4", isCollapsed && "pt-2")}>
            {/* Botão de Logout no Rodapé */}
            <Button 
              variant="outline" 
              className={cn("w-full gap-2", isCollapsed && "w-10 h-10 p-0")}
              onClick={handleLogout} // Chamando a nova função
            >
              {isCollapsed ? (
                <LogOut className="w-4 h-4" />
              ) : (
                <>
                  <LogOut className="w-4 h-4" />
                  Sair do Sistema
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}