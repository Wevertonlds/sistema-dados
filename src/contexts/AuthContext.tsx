import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { User, AccessRequest, Position, ModuleKey } from "@/types/auth";
import { getHierarchyByPosition } from "@/lib/hierarchy";
import { toast } from "@/hooks/use-toast";
import { toast as sonnerToast } from "sonner";

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, fullName: string, position: Position) => Promise<void>;
  logout: () => void;
  requestAccess: (modules: ModuleKey[], justification: string) => Promise<void>;
  pendingRequests: AccessRequest[];
  approveRequest: (requestId: string) => void;
  rejectRequest: (requestId: string) => void;
  getAllUsers: () => User[];
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEYS = {
  USERS: "auth_users",
  CURRENT_USER: "auth_current_user",
  REQUESTS: "auth_requests",
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [pendingRequests, setPendingRequests] = useState<AccessRequest[]>([]);

  const loadPendingRequests = () => {
    const allRequests = JSON.parse(localStorage.getItem(STORAGE_KEYS.REQUESTS) || "[]");
    setPendingRequests(allRequests.filter((r: AccessRequest) => r.status === "pending"));
  };

  useEffect(() => {
    const savedUser = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
    loadPendingRequests();
  }, []);

  const register = async (email: string, password: string, fullName: string, position: Position) => {
    const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || "[]");
    
    if (users.find((u: User) => u.email === email)) {
      toast({
        title: "Erro no cadastro",
        description: "Email já cadastrado no sistema",
        variant: "destructive",
      });
      throw new Error("Email já cadastrado");
    }

    const hierarchy = getHierarchyByPosition(position);
    const newUser: User = {
      id: Math.random().toString(36).substr(2, 9),
      email,
      fullName,
      position,
      hierarchyLevel: hierarchy.level,
      isActive: true,
      needsApproval: true,
      approvedModules: [],
      createdAt: new Date().toISOString(),
    };

    users.push(newUser);
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    
    sonnerToast.success("Cadastro realizado!", {
      description: "Faça login para solicitar acesso aos módulos.",
    });
  };

  const login = async (email: string, password: string) => {
    const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || "[]");
    const foundUser = users.find((u: User) => u.email === email);

    if (!foundUser) {
      toast({
        title: "Erro no login",
        description: "Usuário não encontrado",
        variant: "destructive",
      });
      throw new Error("Usuário não encontrado");
    }

    if (!foundUser.isActive) {
      toast({
        title: "Acesso negado",
        description: "Usuário inativo no sistema",
        variant: "destructive",
      });
      throw new Error("Usuário inativo");
    }

    setUser(foundUser);
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(foundUser));
    
    sonnerToast.success("Login realizado!", {
      description: `Bem-vindo, ${foundUser.fullName}`,
    });
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    sonnerToast.info("Logout realizado", {
      description: "Até logo!",
    });
  };

  const requestAccess = async (modules: ModuleKey[], justification: string) => {
    if (!user) return;

    const requests = JSON.parse(localStorage.getItem(STORAGE_KEYS.REQUESTS) || "[]");
    const newRequest: AccessRequest = {
      id: Math.random().toString(36).substr(2, 9),
      userId: user.id,
      requestedModules: modules,
      justification,
      status: "pending",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    requests.push(newRequest);
    localStorage.setItem(STORAGE_KEYS.REQUESTS, JSON.stringify(requests));
    loadPendingRequests();

    if (user.needsApproval) {
      const updatedUser = { ...user, needsApproval: false };
      const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || "[]");
      const userIndex = users.findIndex((u: User) => u.id === user.id);
      users[userIndex] = updatedUser;
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
      setUser(updatedUser);
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(updatedUser));
    }

    sonnerToast.info("Solicitação enviada!", {
      description: "Sua solicitação está aguardando aprovação.",
    });
  };

  const getAllUsers = (): User[] => {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || "[]");
  };

  const approveRequest = (requestId: string) => {
    const requests = JSON.parse(localStorage.getItem(STORAGE_KEYS.REQUESTS) || "[]");
    const requestIndex = requests.findIndex((r: AccessRequest) => r.id === requestId);
    
    if (requestIndex === -1) return;

    const request = requests[requestIndex];
    requests[requestIndex] = {
      ...request,
      status: "approved",
      approvedBy: user?.id,
      updatedAt: new Date().toISOString(),
    };

    const users = getAllUsers();
    const userIndex = users.findIndex((u: User) => u.id === request.userId);
    
    if (userIndex !== -1) {
      const currentModules = users[userIndex].approvedModules || [];
      users[userIndex].approvedModules = [...new Set([...currentModules, ...request.requestedModules])];
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    }

    localStorage.setItem(STORAGE_KEYS.REQUESTS, JSON.stringify(requests));
    loadPendingRequests();
    
    sonnerToast.success("Solicitação aprovada", {
      description: "Os módulos foram liberados para o usuário.",
    });
  };

  const rejectRequest = (requestId: string) => {
    const requests = JSON.parse(localStorage.getItem(STORAGE_KEYS.REQUESTS) || "[]");
    const requestIndex = requests.findIndex((r: AccessRequest) => r.id === requestId);
    
    if (requestIndex === -1) return;

    requests[requestIndex] = {
      ...requests[requestIndex],
      status: "rejected",
      approvedBy: user?.id,
      updatedAt: new Date().toISOString(),
    };

    localStorage.setItem(STORAGE_KEYS.REQUESTS, JSON.stringify(requests));
    loadPendingRequests();
    
    sonnerToast.warning("Solicitação rejeitada", {
      description: "A solicitação foi recusada.",
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        requestAccess,
        pendingRequests,
        approveRequest,
        rejectRequest,
        getAllUsers,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}