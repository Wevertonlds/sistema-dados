import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { User, AccessRequest, DeletionRequest, Position, RequestedModule, ApprovedModules, ModuleKey, MembershipStatus, InviteCode } from "@/types/auth";
import { toast } from "@/hooks/use-toast";
import { toast as sonnerToast } from "sonner";
import { logAction } from "@/lib/logger";
import { Store, INITIAL_STORES } from "@/lib/stores";
import { getHierarchyByPosition, HIERARCHY_LEVELS, MODULES } from "@/lib/hierarchy";
import { HistoryEntry } from "@/types/hr"; // Importando HistoryEntry

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, fullName: string, position: Position, storeIds: string[]) => Promise<void>;
  logout: () => void;
  createEmployee: (data: Omit<User, 'id' | 'createdAt' | 'isActive' | 'needsApproval' | 'approvedModules' | 'hierarchyLevel'>) => Promise<void>;
  createNewAdmission: (data: Omit<User, 'id' | 'createdAt' | 'isActive' | 'needsApproval' | 'approvedModules' | 'hierarchyLevel' | 'membershipStatus' | 'approvalHistory'> & { password: string }) => Promise<User>; // Retorna User e exige senha
  updateMembershipStatus: (userId: string, status: MembershipStatus, notes: string) => Promise<void>;
  addEmploymentHistoryEntry: (userId: string, entry: Omit<HistoryEntry, 'id' | 'authorId'>) => Promise<void>;
  requestAccess: (modules: RequestedModule[], justification: string) => Promise<void>;
  updateProfile: (userId: string, data: Partial<Pick<User, 'fullName'>>) => Promise<void>;
  pendingRequests: AccessRequest[];
  allRequests: AccessRequest[];
  allDeletionRequests: DeletionRequest[];
  approveRequest: (requestId: string, approvedModules: ApprovedModules) => void;
  rejectRequest: (requestId: string) => void;
  allUsers: User[];
  updateUser: (userId: string, data: Partial<User>) => Promise<void>;
  revokeModuleAccess: (userId: string, moduleKey: ModuleKey) => Promise<void>;
  updateModulePermissions: (userId: string, moduleKey: ModuleKey, permissions: string[]) => Promise<void>;
  deletionRequests: DeletionRequest[];
  requestsToConfirm: DeletionRequest[];
  initiateUserDeletion: (targetUserId: string) => Promise<void>;
  approveUserDeletion: (requestId: string) => Promise<void>;
  rejectUserDeletion: (requestId: string) => Promise<void>;
  confirmFinalDeletion: (requestId: string) => Promise<void>;
  deleteUserImmediately: (targetUserId: string) => Promise<void>;
  stores: Store[];
  addStore: (storeData: Omit<Store, "id">) => Promise<void>;
  updateStore: (storeId: string, storeData: Partial<Omit<Store, "id">>) => Promise<void>;
  deleteStore: (storeId: string) => Promise<void>;
  
  // --- Funções de Convite ---
  generateInviteCode: (userId: string) => Promise<string>;
  validateAndUseInviteCode: (code: string) => Promise<User | null>;
  markInviteCodeAsUsed: (code: string) => Promise<void>; // Nova função
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEYS = {
  USERS: "auth_users",
  CURRENT_USER: "auth_current_user",
  REQUESTS: "auth_requests",
  DELETION_REQUESTS: "auth_deletion_requests",
  STORES: "auth_stores",
  INVITE_CODES: "auth_invite_codes", // Novo storage key
};

// Adicionando campo de senha simulado no User
interface StoredUser extends User {
    password?: string;
}

function getAllUsersFromStorage(): StoredUser[] { return JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || "[]"); }
function getAllStoresFromStorage(): Store[] { return JSON.parse(localStorage.getItem(STORAGE_KEYS.STORES) || "[]"); }
function getAllInviteCodesFromStorage(): InviteCode[] { return JSON.parse(localStorage.getItem(STORAGE_KEYS.INVITE_CODES) || "[]"); }
function saveInviteCodesToStorage(codes: InviteCode[]) { localStorage.setItem(STORAGE_KEYS.INVITE_CODES, JSON.stringify(codes)); }


export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [pendingRequests, setPendingRequests] = useState<AccessRequest[]>([]);
  const [allRequests, setAllRequests] = useState<AccessRequest[]>([]);
  const [allDeletionRequests, setAllDeletionRequests] = useState<DeletionRequest[]>([]);
  const [deletionRequests, setDeletionRequests] = useState<DeletionRequest[]>([]);
  const [requestsToConfirm, setRequestsToConfirm] = useState<DeletionRequest[]>([]);

  const loadStores = useCallback(() => {
    let storesData = getAllStoresFromStorage();
    if (storesData.length === 0) {
      // Seed initial stores if none exist
      storesData = INITIAL_STORES.map(store => ({
        ...store,
        id: Math.random().toString(36).substr(2, 9),
      }));
      localStorage.setItem(STORAGE_KEYS.STORES, JSON.stringify(storesData));
    }
    setStores(storesData);
  }, []);

  const loadUsers = useCallback(() => setAllUsers(getAllUsersFromStorage()), []);
  const loadRequests = useCallback(() => {
    const requests: AccessRequest[] = JSON.parse(localStorage.getItem(STORAGE_KEYS.REQUESTS) || "[]");
    setAllRequests(requests);
    setPendingRequests(requests.filter((r) => r.status === "pending"));
  }, []);
  const loadDeletionRequests = useCallback(() => {
    const requests: DeletionRequest[] = JSON.parse(localStorage.getItem(STORAGE_KEYS.DELETION_REQUESTS) || "[]");
    setAllDeletionRequests(requests);
    setDeletionRequests(requests.filter(r => r.status === 'pending_ceo_approval'));
    const currentUser = JSON.parse(localStorage.getItem(STORAGE_KEYS.CURRENT_USER) || 'null');
    if (currentUser) {
      setRequestsToConfirm(requests.filter(r => r.status === 'pending_final_confirmation' && r.requesterId === currentUser.id));
    }
  }, []);

  useEffect(() => {
    const savedUserJson = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    if (savedUserJson) setUser(JSON.parse(savedUserJson));

    // --- Seeding and Migration logic for first run ---
    let storesData = getAllStoresFromStorage();
    if (storesData.length === 0) {
      storesData = INITIAL_STORES.map(store => ({
        ...store,
        id: Math.random().toString(36).substr(2, 9),
      }));
      localStorage.setItem(STORAGE_KEYS.STORES, JSON.stringify(storesData));
    }

    let usersData = getAllUsersFromStorage();
    if (usersData.length === 0) {
      const hierarchy = getHierarchyByPosition("CEO");
      const ceoUser: StoredUser = {
        id: 'ceo-default-user',
        email: 'ceo@ceo', // NOVO EMAIL
        fullName: 'Admin CEO',
        position: 'CEO',
        hierarchyLevel: hierarchy.level,
        isActive: true,
        needsApproval: false,
        approvedModules: hierarchy.defaultPermissions.reduce((acc, p) => {
          acc[p.module] = [p.level];
          return acc;
        }, {} as ApprovedModules),
        createdAt: new Date().toISOString(),
        storeIds: storesData.map(s => s.id),
        canDeleteUsers: true,
        canUseChat: true,
        canManageModules: true,
        password: '123', // NOVA SENHA
      };
      usersData.push(ceoUser);
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(usersData));
      sonnerToast.info("Usuário Administrador Criado", {
        description: "Use o email 'ceo@ceo' e a senha '123' para o primeiro login.",
      });
    } else {
      // --- Migration for existing users ---
      let needsUpdate = false;
      const updatedUsers = usersData.map(u => {
        let userChanged = false;
        
        // Remove a permissão antiga do módulo audit_log se existir
        if (u.approvedModules.audit_log) {
            delete u.approvedModules.audit_log;
            userChanged = true;
        }
        
        // Remove a propriedade canViewSystemLogs se existir
        if ('canViewSystemLogs' in u) {
            delete u.canViewSystemLogs;
            userChanged = true;
        }
        
        if (u.canUseChat === undefined) {
          u.canUseChat = true;
          userChanged = true;
        }
        if (u.canManageModules === undefined) {
          u.canManageModules = u.position === 'CEO'; // Only CEO gets it by default on migration
          userChanged = true;
        }
        if (userChanged) needsUpdate = true;
        return u;
      });

      if (needsUpdate) {
        localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(updatedUsers));
        usersData = updatedUsers;
      }
    }
    // --- End Seeding and Migration logic ---

    loadStores();
    loadRequests();
    loadUsers();
    loadDeletionRequests();
  }, [loadRequests, loadUsers, loadDeletionRequests, loadStores]);

  const addStore = async (storeData: Omit<Store, "id">) => {
    if (!user?.position !== 'CEO') return;
    const currentStores = getAllStoresFromStorage();
    const newStore: Store = {
      id: Math.random().toString(36).substr(2, 9),
      ...storeData,
    };
    const updatedStores = [...currentStores, newStore];
    localStorage.setItem(STORAGE_KEYS.STORES, JSON.stringify(updatedStores));
    setStores(updatedStores);
    logAction(user, "ADD_STORE", { storeName: newStore.name });
    sonnerToast.success("Loja adicionada com sucesso!");
  };

  const updateStore = async (storeId: string, storeData: Partial<Omit<Store, "id">>) => {
    if (!user?.position !== 'CEO') return;
    const currentStores = getAllStoresFromStorage();
    const storeIndex = currentStores.findIndex(s => s.id === storeId);
    if (storeIndex === -1) return;
    const updatedStore = { ...currentStores[storeIndex], ...storeData };
    currentStores[storeIndex] = updatedStore;
    localStorage.setItem(STORAGE_KEYS.STORES, JSON.stringify(currentStores));
    setStores(currentStores);
    logAction(user, "UPDATE_STORE", { storeId, storeName: updatedStore.name });
    sonnerToast.success("Loja atualizada com sucesso!");
  };

  const deleteStore = async (storeId: string) => {
    if (!user?.position !== 'CEO') return;
    const currentStores = getAllStoresFromStorage();
    const updatedStores = currentStores.filter(s => s.id !== storeId);
    localStorage.setItem(STORAGE_KEYS.STORES, JSON.stringify(updatedStores));
    setStores(updatedStores);
    logAction(user, "DELETE_STORE", { storeId });
    sonnerToast.warning("Loja removida do sistema.");
  };

  const register = async (email: string, password: string, fullName: string, position: Position, storeIds: string[]) => {
    const users = getAllUsersFromStorage();
    
    if (users.find((u: User) => u.email === email)) {
      toast({
        title: "Erro no cadastro",
        description: "Email já cadastrado no sistema",
        variant: "destructive",
      });
      throw new Error("Email já cadastrado");
    }

    const hierarchy = getHierarchyByPosition(position);
    const newUser: StoredUser = {
      id: Math.random().toString(36).substr(2, 9),
      email,
      fullName,
      position,
      hierarchyLevel: hierarchy.level,
      isActive: true,
      needsApproval: true,
      approvedModules: {},
      createdAt: new Date().toISOString(),
      storeIds,
      canUseChat: true,
      canManageModules: false,
      password, // Armazena a senha
    };

    if (position === "CEO") {
      newUser.needsApproval = false;
      newUser.canDeleteUsers = true;
      newUser.canManageModules = true;
      // CEO gets all default permissions immediately
      newUser.approvedModules = hierarchy.defaultPermissions.reduce((acc, p) => {
        acc[p.module] = [p.level];
        return acc;
      }, {} as ApprovedModules);
    }

    users.push(newUser);
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    logAction(newUser, "REGISTER", { email, position, storeIds });
    loadUsers();
    
    sonnerToast.success("Cadastro realizado!", {
      description: "Faça login para solicitar acesso aos módulos.",
    });
  };

  const createEmployee = async (data: Omit<User, 'id' | 'createdAt' | 'isActive' | 'needsApproval' | 'approvedModules' | 'hierarchyLevel'>) => {
    if (!user) throw new Error("Apenas usuários autenticados podem criar colaboradores.");

    const users = getAllUsersFromStorage();
    if (users.some(u => u.email === data.email)) {
      sonnerToast.error("Erro ao criar colaborador", { description: "Este email já está em uso." });
      throw new Error("Email já cadastrado");
    }

    const hierarchy = getHierarchyByPosition(data.position);
    const newEmployee: StoredUser = {
      ...data,
      id: Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString(),
      isActive: true,
      needsApproval: true,
      approvedModules: {},
      hierarchyLevel: hierarchy.level,
      canUseChat: true,
      canManageModules: false,
      password: 'password', // Senha padrão para novos colaboradores criados diretamente
    };

    users.push(newEmployee);
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    logAction(user, "CREATE_EMPLOYEE", { newEmployeeEmail: newEmployee.email, newEmployeePosition: newEmployee.position });
    loadUsers();
    sonnerToast.success("Colaborador criado com sucesso!", {
      description: `${newEmployee.fullName} agora pode acessar o sistema com as credenciais fornecidas.`,
    });
  };

  const createNewAdmission = async (data: Omit<User, 'id' | 'createdAt' | 'isActive' | 'needsApproval' | 'approvedModules' | 'hierarchyLevel' | 'membershipStatus' | 'approvalHistory'> & { password: string }): Promise<User> => {
    if (!user) throw new Error("Ação não permitida.");

    const users = getAllUsersFromStorage();
    if (users.some(u => u.email === data.email)) {
      throw new Error("Este email já está em uso.");
    }

    const hierarchy = getHierarchyByPosition(data.position as Position);
    const newAssociate: StoredUser = {
      ...data,
      id: Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString(),
      isActive: true, // Ativo, mas pendente de aprovação de ficha
      needsApproval: true, // Precisa de aprovação de módulos
      approvedModules: {},
      hierarchyLevel: hierarchy.level,
      membershipStatus: "PENDENTE",
      approvalHistory: [{
        timestamp: new Date().toISOString(),
        actorId: user.id,
        actorName: user.fullName,
        status: "PENDENTE",
        notes: "Ficha de admissão criada."
      }],
      canUseChat: true,
      canManageModules: false,
      position: data.position as Position,
      password: data.password, // Armazena a senha
    };

    users.push(newAssociate);
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    logAction(user, "CREATE_ADMISSION", { newAssociateEmail: newAssociate.email });
    loadUsers();
    return newAssociate; // Retorna o novo usuário
  };

  const updateMembershipStatus = async (userId: string, status: MembershipStatus, notes: string) => {
    if (!user) return;
    const users = getAllUsersFromStorage();
    const userIndex = users.findIndex(u => u.id === userId);
    if (userIndex === -1) return;

    const userToUpdate = users[userIndex];
    userToUpdate.membershipStatus = status;
    
    const historyEntry = {
      timestamp: new Date().toISOString(),
      actorId: user.id,
      actorName: user.fullName,
      status,
      notes,
    };
    userToUpdate.approvalHistory = [...(userToUpdate.approvalHistory || []), historyEntry];

    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    logAction(user, "UPDATE_MEMBERSHIP_STATUS", { targetUserId: userId, newStatus: status, notes });
    loadUsers();
    sonnerToast.success("Status da ficha atualizado com sucesso!");
  };
  
  const addEmploymentHistoryEntry = async (userId: string, entry: Omit<HistoryEntry, 'id' | 'authorId'>) => {
    if (!user) return;
    const users = getAllUsersFromStorage();
    const userIndex = users.findIndex(u => u.id === userId);
    if (userIndex === -1) return;

    const userToUpdate = users[userIndex];
    const newEntry: HistoryEntry = {
        ...entry,
        id: Math.random().toString(36).substr(2, 9),
        authorId: user.id,
    };
    
    userToUpdate.employmentHistory = [...(userToUpdate.employmentHistory || []), newEntry].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    logAction(user, "ADD_EMPLOYMENT_HISTORY", { targetUserId: userId, type: entry.type });
    loadUsers();
    sonnerToast.success("Registro de histórico adicionado com sucesso!");
  };

  const login = async (email: string, password: string) => {
    const users = getAllUsersFromStorage();
    // Busca o usuário pelo email
    const foundUser = users.find((u: StoredUser) => u.email === email);

    if (!foundUser) {
      toast({
        title: "Erro no login",
        description: "Usuário não encontrado",
        variant: "destructive",
      });
      throw new Error("Usuário não encontrado");
    }
    
    // Verifica a senha
    if (foundUser.password !== password) {
        toast({
            title: "Erro no login",
            description: "Senha incorreta",
            variant: "destructive",
        });
        throw new Error("Senha incorreta");
    }

    if (!foundUser.isActive) {
      toast({
        title: "Acesso negado",
        description: "Usuário inativo no sistema",
        variant: "destructive",
      });
      throw new Error("Usuário inativo");
    }

    // Remove a senha do objeto que vai para o estado do React
    const userWithoutPassword: User = (({ password, ...rest }) => rest)(foundUser);

    setUser(userWithoutPassword);
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(userWithoutPassword));
    logAction(userWithoutPassword, "LOGIN");
    
    sonnerToast.success("Login realizado!", {
      description: `Bem-vindo, ${foundUser.fullName}`,
    });
  };

  const logout = () => {
    if (user) {
      logAction(user, "LOGOUT");
    }
    setUser(null);
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    sonnerToast.info("Logout realizado", {
      description: "Até logo!",
    });
  };

  const requestAccess = async (modules: RequestedModule[], justification: string) => {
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
    loadRequests();
    logAction(user, "ACCESS_REQUEST", { modules, justification });

    if (user.needsApproval) {
      const updatedUser = { ...user, needsApproval: false };
      const users = getAllUsersFromStorage();
      const userIndex = users.findIndex((u: User) => u.id === user.id);
      users[userIndex] = updatedUser;
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
      setUser(updatedUser);
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(updatedUser));
      loadUsers();
    }

    sonnerToast.info("Solicitação enviada!", {
      description: "Sua solicitação está aguardando aprovação.",
    });
  };

  const approveRequest = (requestId: string, approvedModules: ApprovedModules) => {
    if (!user) return;
    const requests = JSON.parse(localStorage.getItem(STORAGE_KEYS.REQUESTS) || "[]");
    const requestIndex = requests.findIndex((r: AccessRequest) => r.id === requestId);
    
    if (requestIndex === -1) return;

    const request = requests[requestIndex];
    requests[requestIndex] = {
      ...request,
      status: "approved",
      approvedBy: user.id,
      updatedAt: new Date().toISOString(),
    };

    const users = getAllUsersFromStorage();
    const userIndex = users.findIndex((u: User) => u.id === request.userId);
    
    if (userIndex !== -1) {
      const userToUpdate = users[userIndex];
      
      // Merge approved modules with existing ones
      const newApprovedModules = { ...userToUpdate.approvedModules };
      for (const moduleKey in approvedModules) {
        const permissions = approvedModules[moduleKey as keyof ApprovedModules];
        if (permissions && permissions.length > 0) {
          newApprovedModules[moduleKey as keyof ApprovedModules] = permissions;
        } else {
          delete newApprovedModules[moduleKey as keyof ApprovedModules];
        }
      }
      
      userToUpdate.approvedModules = newApprovedModules;

      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
      logAction(user, "APPROVE_REQUEST", { requestId, targetUserId: userToUpdate.id, modules: approvedModules });
      loadUsers();
    }

    localStorage.setItem(STORAGE_KEYS.REQUESTS, JSON.stringify(requests));
    loadRequests();
    
    sonnerToast.success("Solicitação aprovada", {
      description: "As permissões foram liberadas para o usuário.",
    });
  };

  const rejectRequest = (requestId: string) => {
    if (!user) return;
    const requests = JSON.parse(localStorage.getItem(STORAGE_KEYS.REQUESTS) || "[]");
    const requestIndex = requests.findIndex((r: AccessRequest) => r.id === requestId);
    
    if (requestIndex === -1) return;

    const request = requests[requestIndex];
    requests[requestIndex] = {
      ...request,
      status: "rejected",
      approvedBy: user.id,
      updatedAt: new Date().toISOString(),
    };

    localStorage.setItem(STORAGE_KEYS.REQUESTS, JSON.stringify(requests));
    loadRequests();
    logAction(user, "REJECT_REQUEST", { requestId, targetUserId: request.userId });
    
    sonnerToast.warning("Solicitação rejeitada", {
      description: "A solicitação foi recusada.",
    });
  };

  const updateProfile = async (userId: string, data: Partial<Pick<User, 'fullName'>>) => {
    if (!user) return;
    const users = getAllUsersFromStorage();
    const userIndex = users.findIndex((u) => u.id === userId);

    if (userIndex === -1) throw new Error("User not found");

    const updatedUser = { ...users[userIndex], ...data };
    users[userIndex] = updatedUser;
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));

    if (user.id === userId) {
      // Remove a senha antes de salvar no estado do React
      const userWithoutPassword: User = (({ password, ...rest }) => rest)(updatedUser);
      setUser(userWithoutPassword);
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(userWithoutPassword));
    }
    
    logAction(user, "UPDATE_PROFILE", { targetUserId: userId, changes: data });
    sonnerToast.success("Perfil atualizado com sucesso!");
    loadUsers();
  };

  const updateUser = async (userId: string, data: Partial<User>) => {
    if (!user) return;
    const users = getAllUsersFromStorage();
    const userIndex = users.findIndex((u) => u.id === userId);

    if (userIndex === -1) throw new Error("User not found");

    const originalUser = users[userIndex];
    
    // Mesclagem profunda para objetos aninhados
    const updatedUser: StoredUser = { 
        ...originalUser, 
        ...data,
        // Garante que os objetos aninhados sejam inicializados como vazios se forem undefined
        address: data.address ? { ...(originalUser.address || {}), ...data.address } : originalUser.address,
        bankDetails: data.bankDetails ? { ...(originalUser.bankDetails || {}), ...data.bankDetails } : originalUser.bankDetails,
    };

    if (data.position && data.position !== originalUser.position) {
      const hierarchy = getHierarchyByPosition(data.position);
      updatedUser.hierarchyLevel = hierarchy.level;
    }

    users[userIndex] = updatedUser;
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));

    if (user.id === userId) {
      // Remove a senha antes de salvar no estado do React
      const userWithoutPassword: User = (({ password, ...rest }) => rest)(updatedUser);
      setUser(userWithoutPassword);
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(userWithoutPassword));
    }
    
    logAction(user, "UPDATE_USER", { targetUserId: userId, changes: data });
    // Removendo sonnerToast aqui para evitar spam durante o onboarding
    loadUsers();
  };

  const revokeModuleAccess = async (userId: string, moduleKey: ModuleKey) => {
    if (!user) return;
    const users = getAllUsersFromStorage();
    const userIndex = users.findIndex((u) => u.id === userId);

    if (userIndex === -1) throw new Error("User not found");

    const userToUpdate = users[userIndex];
    const newApprovedModules = { ...userToUpdate.approvedModules };
    
    delete newApprovedModules[moduleKey];

    const updatedUser = { ...userToUpdate, approvedModules: newApprovedModules };
    users[userIndex] = updatedUser;
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));

    if (user.id === userId) {
      // Remove a senha antes de salvar no estado do React
      const userWithoutPassword: User = (({ password, ...rest }) => rest)(updatedUser);
      setUser(userWithoutPassword);
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(userWithoutPassword));
    }
    
    logAction(user, "REVOKE_MODULE_ACCESS", { targetUserId: userId, moduleKey });
    sonnerToast.warning(`Acesso ao módulo ${MODULES[moduleKey]?.name || moduleKey} revogado.`);
    loadUsers();
  };

  const updateModulePermissions = async (userId: string, moduleKey: ModuleKey, permissions: string[]) => {
    if (!user) return;
    const users = getAllUsersFromStorage();
    const userIndex = users.findIndex((u) => u.id === userId);

    if (userIndex === -1) throw new Error("User not found");

    const userToUpdate = users[userIndex];
    const newApprovedModules = { ...userToUpdate.approvedModules };
    
    if (permissions.length > 0) {
        newApprovedModules[moduleKey] = permissions as any; // Cast to PermissionLevel[]
    } else {
        delete newApprovedModules[moduleKey];
    }

    const updatedUser = { ...userToUpdate, approvedModules: newApprovedModules };
    users[userIndex] = updatedUser;
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));

    if (user.id === userId) {
      // Remove a senha antes de salvar no estado do React
      const userWithoutPassword: User = (({ password, ...rest }) => rest)(updatedUser);
      setUser(userWithoutPassword);
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(userWithoutPassword));
    }
    
    logAction(user, "UPDATE_MODULE_PERMISSIONS", { targetUserId: userId, moduleKey, permissions });
    loadUsers();
  };

  const initiateUserDeletion = async (targetUserId: string) => {
    if (!user) return;
    const requests: DeletionRequest[] = JSON.parse(localStorage.getItem(STORAGE_KEYS.DELETION_REQUESTS) || "[]");
    const newRequest: DeletionRequest = {
      id: Math.random().toString(36).substr(2, 9),
      targetUserId,
      requesterId: user.id,
      status: "pending_ceo_approval",
      createdAt: new Date().toISOString(),
    };
    requests.push(newRequest);
    localStorage.setItem(STORAGE_KEYS.DELETION_REQUESTS, JSON.stringify(requests));
    logAction(user, "INITIATE_USER_DELETION", { targetUserId });
    loadDeletionRequests();
    sonnerToast.info("Solicitação de exclusão enviada", {
      description: "A exclusão do usuário aguarda aprovação do CEO.",
    });
  };

  const approveUserDeletion = async (requestId: string) => {
    if (!user || user.position !== 'CEO') return;
    const requests: DeletionRequest[] = JSON.parse(localStorage.getItem(STORAGE_KEYS.DELETION_REQUESTS) || "[]");
    const requestIndex = requests.findIndex(r => r.id === requestId);
    if (requestIndex === -1) return;

    requests[requestIndex].status = 'pending_final_confirmation';
    localStorage.setItem(STORAGE_KEYS.DELETION_REQUESTS, JSON.stringify(requests));
    logAction(user, "APPROVE_DELETION_REQUEST", { requestId, targetUserId: requests[requestIndex].targetUserId });
    loadDeletionRequests();
    sonnerToast.success("Solicitação de exclusão aprovada", {
      description: "Aguardando confirmação final do solicitante.",
    });
  };

  const rejectUserDeletion = async (requestId: string) => {
    if (!user || user.position !== 'CEO') return;
    const requests: DeletionRequest[] = JSON.parse(localStorage.getItem(STORAGE_KEYS.DELETION_REQUESTS) || "[]");
    const requestIndex = requests.findIndex(r => r.id === requestId);
    if (requestIndex === -1) return;

    requests[requestIndex].status = 'rejected';
    localStorage.setItem(STORAGE_KEYS.DELETION_REQUESTS, JSON.stringify(requests));
    logAction(user, "REJECT_USER_DELETION", { requestId, targetUserId: requests[requestIndex].targetUserId });
    loadDeletionRequests();
    sonnerToast.warning("Exclusão rejeitada");
  };

  const confirmFinalDeletion = async (requestId: string) => {
    if (!user) return;
    const requests: DeletionRequest[] = JSON.parse(localStorage.getItem(STORAGE_KEYS.DELETION_REQUESTS) || "[]");
    const requestIndex = requests.findIndex(r => r.id === requestId);
    if (requestIndex === -1) return;

    const request = requests[requestIndex];
    if (request.requesterId !== user.id || request.status !== 'pending_final_confirmation') {
      sonnerToast.error("Ação não permitida.");
      return;
    }

    await deleteUserImmediately(request.targetUserId);

    requests[requestIndex].status = 'completed';
    localStorage.setItem(STORAGE_KEYS.DELETION_REQUESTS, JSON.stringify(requests));
    logAction(user, "CONFIRM_FINAL_DELETION", { requestId, targetUserId: request.targetUserId });
    loadDeletionRequests();
  };

  const deleteUserImmediately = async (targetUserId: string) => {
    if (!user) return;
    let users = getAllUsersFromStorage();
    const targetUser = users.find(u => u.id === targetUserId);
    if (!targetUser) return;

    users = users.filter(u => u.id !== targetUserId);
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    logAction(user, "DELETE_USER_IMMEDIATELY", { targetUserId, targetUserEmail: targetUser.email });
    loadUsers();
    sonnerToast.success("Usuário excluído com sucesso!");
  };
  
  // --- Funções de Convite ---
  const generateInviteCode = useCallback(async (userId: string): Promise<string> => {
    if (!user) throw new Error("Apenas RH pode gerar códigos.");
    
    const codes = getAllInviteCodesFromStorage();
    const existingCode = codes.find(c => c.userId === userId && !c.used && new Date(c.expiresAt) > new Date());
    
    if (existingCode) {
        // Se o código for para um usuário que está em revisão, podemos reutilizá-lo
        const targetUser = getAllUsersFromStorage().find(u => u.id === userId);
        if (targetUser?.membershipStatus === 'REVISAR_DOCUMENTOS') {
            // Se estiver em revisão, marcamos como não usado para permitir o reenvio da ficha
            existingCode.used = false;
            saveInviteCodesToStorage(codes);
            sonnerToast.info("Código existente reutilizado para revisão.", { description: `O código ${existingCode.code} ainda é válido.` });
            return existingCode.code;
        }
        
        sonnerToast.info("Código existente reutilizado.", { description: `O código ${existingCode.code} ainda é válido.` });
        return existingCode.code;
    }

    const newCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // Expira em 7 dias

    const inviteCode: InviteCode = {
        code: newCode,
        userId,
        expiresAt: expiresAt.toISOString(),
        used: false,
    };

    // Remove códigos antigos não utilizados para este usuário
    const updatedCodes = codes.filter(c => c.userId !== userId || c.used || new Date(c.expiresAt) < new Date());
    updatedCodes.push(inviteCode);
    saveInviteCodesToStorage(updatedCodes);
    
    logAction(user, "GENERATE_INVITE_CODE", { targetUserId: userId, code: newCode });
    return newCode;
  }, [user]);

  const validateAndUseInviteCode = useCallback(async (code: string): Promise<User | null> => {
    const codes = getAllInviteCodesFromStorage();
    const codeIndex = codes.findIndex(c => c.code === code);

    if (codeIndex === -1) {
        sonnerToast.error("Código inválido.", { description: "O código não foi encontrado." });
        return null;
    }

    const inviteCode = codes[codeIndex];
    const targetUser = getAllUsersFromStorage().find(u => u.id === inviteCode.userId); // Busca a versão mais recente

    if (!targetUser) {
        sonnerToast.error("Usuário não encontrado.", { description: "O usuário associado ao código não existe mais." });
        return null;
    }

    if (inviteCode.used && targetUser.membershipStatus !== 'REVISAR_DOCUMENTOS') {
        sonnerToast.error("Código já utilizado.", { description: "Este código já foi usado para preencher a ficha." });
        return null;
    }

    if (new Date(inviteCode.expiresAt) < new Date()) {
        sonnerToast.error("Código expirado.", { description: "O código de convite expirou." });
        return null;
    }
    
    // Permite o uso se for PENDENTE (primeiro uso) ou REVISAR_DOCUMENTOS (revisão)
    if (targetUser.membershipStatus !== 'PENDENTE' && targetUser.membershipStatus !== 'REVISAR_DOCUMENTOS') {
        sonnerToast.error("Ficha já processada.", { description: `O status da ficha é '${targetUser.membershipStatus}'.` });
        return null;
    }
    
    // Força a recarga dos usuários para garantir que o estado do contexto seja atualizado
    // antes que o Onboarding tente ler o targetUser.
    loadUsers(); 

    // Remove a senha antes de retornar o objeto User
    const userWithoutPassword: User = (({ password, ...rest }) => rest)(targetUser);
    return userWithoutPassword;
  }, [loadUsers]);
  
  const markInviteCodeAsUsed = useCallback(async (code: string) => {
    const codes = getAllInviteCodesFromStorage();
    const codeIndex = codes.findIndex(c => c.code === code);
    if (codeIndex !== -1) {
        codes[codeIndex].used = true;
        saveInviteCodesToStorage(codes);
    }
  }, []);
  // --- Fim Funções de Convite ---


  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        createEmployee,
        createNewAdmission: createNewAdmission as AuthContextType['createNewAdmission'], // Cast para ignorar a senha no tipo retornado
        updateMembershipStatus,
        addEmploymentHistoryEntry,
        requestAccess,
        updateProfile,
        pendingRequests,
        allRequests,
        allDeletionRequests,
        approveRequest,
        rejectRequest,
        allUsers,
        updateUser,
        revokeModuleAccess,
        updateModulePermissions,
        deletionRequests,
        requestsToConfirm,
        initiateUserDeletion,
        approveUserDeletion,
        rejectUserDeletion,
        confirmFinalDeletion,
        deleteUserImmediately,
        stores,
        addStore,
        updateStore,
        deleteStore,
        generateInviteCode,
        validateAndUseInviteCode,
        markInviteCodeAsUsed,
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