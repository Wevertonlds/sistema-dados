import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Cog,
  FileText,
  Gauge,
  LogOut,
  Package,
  Settings,
  Shield,
  Store,
  Folder,
  Users,
  GraduationCap,
  Briefcase, 
  Target, // Importando Target para Metas
} from "lucide-react";

const NavLink = ({ to, icon: Icon, children }: { to: string; icon: React.ElementType; children: React.ReactNode }) => {
  const location = useLocation();
  const isActive = location.pathname === to;

  return (
    <Link
      to={to}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:bg-muted hover:text-foreground",
        isActive && "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground"
      )}
    >
      <Icon className="h-4 w-4" />
      {children}
    </Link>
  );
};

export function Sidebar() {
  const { user, logout } = useAuth();
  const { settings } = useSettings();

  if (!user) return null;

  const isCEO = user.position === 'CEO';
  const canManage = user.hierarchyLevel <= 2; // CEO and DIRETOR
  
  // Módulos de Conteúdo
  const canAccessDocumentation = user.approvedModules.documentation;
  const canAccessHR = user.approvedModules.hr;
  const canAccessGoals = user.approvedModules.goals; // NOVO

  return (
    <div className="hidden md:flex flex-col border-r bg-background w-[220px] lg:w-[280px] shrink-0">
      <div className="flex h-full max-h-screen flex-col gap-2">
        {/* Header do Perfil com fundo sutil */}
        <div className="flex h-14 lg:h-[60px] items-center border-b px-4 bg-muted/40">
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
              <p className="text-xs text-muted-foreground">{user.position}</p>
            </div>
            <Button variant="ghost" size="icon" onClick={logout} className="shrink-0">
              <LogOut className="w-4 w-4" />
            </Button>
          </div>
        </div>
        
        {/* Navegação */}
        <div className="flex-1 overflow-y-auto">
          <nav className="grid items-start px-2 text-sm font-medium lg:px-4 gap-1 py-4">
            <NavLink to="/dashboard" icon={Gauge}>
              Dashboard
            </NavLink>
            
            {/* Módulos de Conteúdo (Visíveis apenas se não for CEO E tiver permissão) */}
            {!isCEO && canAccessDocumentation && (
              <NavLink to="/documentation" icon={Folder}>
                Documentação
              </NavLink>
            )}
            
            {/* Módulo de RH (Visível apenas se não for CEO E tiver permissão) */}
            {!isCEO && canAccessHR && (
              <NavLink to="/hr" icon={Briefcase}>
                Recursos Humanos
              </NavLink>
            )}
            
            {/* Módulo de Metas (Visível apenas se não for CEO E tiver permissão) */}
            {!isCEO && canAccessGoals && (
              <NavLink to="/goals" icon={Target}>
                Metas
              </NavLink>
            )}
            
            {/* Módulos de Gerenciamento (Visíveis para CEO/DIRETOR) */}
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
        
        {/* Rodapé do Sistema */}
        <div className="mt-auto p-4 border-t bg-muted/40">
          <div className="flex items-center gap-2 font-semibold text-sm text-muted-foreground">
            <Shield className="h-5 w-5 text-primary" />
            <span className="">{settings.systemName}</span>
          </div>
        </div>
      </div>
    </div>
  );
}