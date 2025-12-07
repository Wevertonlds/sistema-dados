import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { User, AccessRequest, DeletionRequest, Position, RequestedModule, ApprovedModules, ModuleKey } from "@/types/auth";
import { toast } from "@/hooks/use-toast";
import { toast as sonnerToast } from "sonner";
import { logAction } from "@/lib/logger";
import { Store, initializeStore } from "@/lib/stores";
import { getHierarchyByPosition, HIERARCHY_LEVELS, MODULES, POSITIONS } from "@/lib/hierarchy";
import { v4 as uuidv4 } from 'uuid'; // Adicionando UUID para IDs

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, fullName: string, position: Position, storeIds: string[]) => Promise<void>;
  createEmployee: (data: Omit<User, 'id' | 'createdAt' | 'isActive' | 'needsApproval' | 'approvedModules' | 'hierarchyLevel'> & { password: string }) => Promise<void>;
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
  addStore: (storeData: Omit<Store, "id" | "operatingHours"> & { operatingHours?: Store['operatingHours'] }) => Promise<void>;
  updateStore: (storeId: string, storeData: Partial<Omit<Store, "id">>) => Promise<void>;
  deleteStore: (storeId: string) => Promise<void>;
  positions: Position[];
  addPosition: (position: Position) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEYS = {
  USERS: "auth_users",
  CURRENT_USER: "auth_current_user",
  REQUESTS: "auth_requests",
  DELETION_REQUESTS: "auth_deletion_requests",
  STORES: "auth_stores",
  POSITIONS: "auth_positions",
};

interface StoredUser extends User {
    password?: string;
}

// --- LocalStorage Utilities ---

function getAllUsersFromStorage(): StoredUser[] {
    try {
        const usersJson = localStorage.getItem(STORAGE_KEYS.USERS);
        return usersJson ? JSON.parse(usersJson) : [];
    } catch {
        return [];
    }
}

function saveAllUsersToStorage(users: StoredUser[]) {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
}

function getAllRequestsFromStorage(): AccessRequest[] {
    try {
        const requestsJson = localStorage.getItem(STORAGE_KEYS.REQUESTS);
        return requestsJson ? JSON.parse(requestsJson) : [];
    } catch {
        return [];
    }
}

function saveAllRequestsToStorage(requests: AccessRequest[]) {
    localStorage.setItem(STORAGE_KEYS.REQUESTS, JSON.stringify(requests));
}

function getAllDeletionRequestsFromStorage(): DeletionRequest[] {
    try {
        const requestsJson = localStorage.getItem(STORAGE_KEYS.DELETION_REQUESTS);
        return requestsJson ? JSON.parse(requestsJson) : [];
    } catch {
        return [];
    }
}

function saveAllDeletionRequestsToStorage(requests: DeletionRequest[]) {
    localStorage.setItem(STORAGE_KEYS.DELETION_REQUESTS, JSON.stringify(requests));
}

function getAllStoresFromStorage(): Store[] {
    try {
        const storesJson = localStorage.getItem(STORAGE_KEYS.STORES);
        return storesJson ? JSON.parse(storesJson) : [];
    } catch {
        return [];
    }
}

function saveAllStoresToStorage(stores: Store[]) {
    localStorage.setItem(STORAGE_KEYS.STORES, JSON.stringify(stores));
}

function getPositionsFromStorage(): Position[] {
    try {
        const positionsJson = localStorage.getItem(STORAGE_KEYS.POSITIONS);
        return positionsJson ? JSON.parse(positionsJson) : POSITIONS;
    } catch {
        return POSITIONS;
    }
}

function savePositionsToStorage(positions: Position[]) {
    localStorage.setItem(STORAGE_KEYS.POSITIONS, JSON.stringify(positions));
}

// --- Initial Data Setup (CEO Master) ---

const initialSetup = () => {
    const users = getAllUsersFromStorage();
    if (users.length === 0) {
        const ceoId = uuidv4();
        const initialStoreId = uuidv4();
        
        const initialStore: Store = {
            id: initialStoreId,
            name: "Matriz Global",
            cnpj: "00.000.000/0001-00",
            phone: "(11) 99999-8888",
            email: "matriz@sistema.com",
            address: { street: "Rua Principal, 100", city: "São Paulo", state: "SP", zip: "01000-000" },
            employeeCount: 1,
            operatingHours: initializeStore({} as any).operatingHours,
        };
        
        const ceoUser: StoredUser = {
            id: ceoId,
            email: "ceo@ceo", // NOVO EMAIL
            password: "123", // NOVA SENHA
            fullName: "CEO Master",
            position: "CEO",
            hierarchyLevel: 1,
            isActive: true,
            needsApproval: false,
            approvedModules: { hr: ['FULL'], documentation: ['FULL'] },
            createdAt: new Date().toISOString(),
            storeIds: [initialStoreId],
            canApproveUpToLevel: 10,
            canDeleteUsers: true,
            canUseChat: true,
            canManageModules: true, // GARANTIDO
            canManageUsers: true, // GARANTIDO
        };
        
        saveAllUsersToStorage([ceoUser]);
        saveAllStoresToStorage([initialStore]);
        savePositionsToStorage(POSITIONS);
        
        return { initialUser: ceoUser, initialStores: [initialStore] };
    }
    return { initialUser: null, initialStores: getAllStoresFromStorage() };
};

// --- Auth Provider Component ---

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [pendingRequests, setPendingRequests] = useState<AccessRequest[]>([]);
  const [allRequests, setAllRequests] = useState<AccessRequest[]>([]);
  const [allDeletionRequests, setAllDeletionRequests] = useState<DeletionRequest[]>([]);
  const [deletionRequests, setDeletionRequests] = useState<DeletionRequest[]>([]);
  const [requestsToConfirm, setRequestsToConfirm] = useState<DeletionRequest[]>([]);

  // --- Loaders ---

  const loadAllData = useCallback(() => {
    const { initialUser, initialStores } = initialSetup();
    
    let storedUsers = getAllUsersFromStorage();
    const storedRequests = getAllRequestsFromStorage();
    const storedDeletionRequests = getAllDeletionRequestsFromStorage();
    const storedPositions = getPositionsFromStorage();
    
    // CORREÇÃO DE SEGURANÇA: Garante que o CEO sempre tenha permissões de gerenciamento
    storedUsers = storedUsers.map(u => {
        if (u.position === 'CEO') {
            return {
                ...u,
                canManageModules: true,
                canManageUsers: true,
                canDeleteUsers: true,
                canApproveUpToLevel: 10,
            };
        }
        return u;
    });
    saveAllUsersToStorage(storedUsers); // Salva a correção

    setAllUsers(storedUsers);
    setAllRequests(storedRequests);
    setAllDeletionRequests(storedDeletionRequests);
    setStores(initialStores);
    setPositions(storedPositions);

    // Tenta carregar o usuário logado da sessão
    const currentUserJson = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    if (currentUserJson) {
        const currentUser = JSON.parse(currentUserJson);
        // Garante que o usuário da sessão ainda existe na lista de usuários
        const activeUser = storedUsers.find(u => u.id === currentUser.id);
        if (activeUser) {
            setUser(activeUser);
        } else {
            localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
            setUser(null);
        }
    } else if (initialUser) {
        // Se for a primeira execução, o CEO é o usuário inicial
        setUser(initialUser);
        localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(initialUser));
    }
  }, []);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // --- Request Filtering (Recalculated on dependency change) ---
  useEffect(() => {
    if (!user || allUsers.length === 0) {
        setPendingRequests([]);
        return;
    }
    
    const userHierarchy = getHierarchyByPosition(user.position);
    const approvalLevel = user.canApproveUpToLevel ?? userHierarchy.canApproveUpToLevel;

    const pending = allRequests.filter(request => {
        if (request.status !== 'pending') return false;
        
        const requester = allUsers.find(u => u.id === request.userId);
        
        // Se o solicitante for o próprio usuário logado, ele não pode aprovar a própria requisição.
        if (request.userId === user.id) return false;
        
        // Regra 1: O CEO (Nível 1) vê todas as solicitações pendentes.
        if (user.hierarchyLevel === 1) {
            return true;
        }
        
        // Se o perfil do solicitante não foi carregado (requester é null), 
        // e o usuário logado não é CEO, não podemos determinar a hierarquia, então filtramos.
        if (!requester) return false; 
        
        const requesterHierarchy = getHierarchyByPosition(requester.position);
        
        // Regra 2: Outros aprovadores só veem solicitações de níveis abaixo deles (nível maior).
        if (requesterHierarchy.level > user.hierarchyLevel) {
            // E verifica se o nível de aprovação do aprovador cobre o nível do solicitante.
            return requesterHierarchy.level <= approvalLevel;
        }
        
        return false;
    });

    setPendingRequests(pending);
    
    // Filtra requisições de exclusão (Mock)
    const pendingCEO = allDeletionRequests.filter(req => req.status === 'pending_ceo_approval');
    const pendingConfirm = allDeletionRequests.filter(req => req.status === 'pending_final_confirmation' && req.requesterId === user.id);

    setDeletionRequests(pendingCEO);
    setRequestsToConfirm(pendingConfirm);
    
  }, [user, allUsers, allRequests, allDeletionRequests]);


  // --- Auth Actions ---

  const login = async (email: string, password: string) => {
    const storedUsers = getAllUsersFromStorage();
    const loggedInUser = storedUsers.find(u => u.email === email && u.password === password);

    if (!loggedInUser) {
      toast({
        title: "Erro no Login",
        description: "Email ou senha inválidos.",
        variant: "destructive",
      });
      throw new Error("Invalid credentials");
    }

    if (!loggedInUser.isActive) {
      toast({
        title: "Acesso Bloqueado",
        description: "Sua conta está inativa. Entre em contato com o administrador.",
        variant: "destructive",
      });
      throw new Error("User inactive");
    }
    
    // Remove a senha antes de salvar no estado do contexto
    const userWithoutPassword: User = loggedInUser; 
    delete (userWithoutPassword as StoredUser).password;

    setUser(userWithoutPassword);
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(userWithoutPassword));
    logAction(userWithoutPassword, "LOGIN", { email: userWithoutPassword.email });
    
    sonnerToast.success(`Bem-vindo(a), ${userWithoutPassword.fullName}!`);
    loadAllData(); // Recarrega todos os dados para garantir consistência
  };

  const logout = async () => {
    if (user) {
      logAction(user, "LOGOUT", { email: user.email });
    }
    setUser(null);
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    sonnerToast.info("Você foi desconectado(a).");
    loadAllData(); // Recarrega para limpar estados
  };

  const register = async (email: string, password: string, fullName: string, position: Position, storeIds: string[]) => {
    const storedUsers = getAllUsersFromStorage();
    if (storedUsers.some(u => u.email === email)) {
        sonnerToast.error("Erro no cadastro", { description: "Este email já está em uso." });
        throw new Error("Email already in use");
    }
    
    const hierarchy = getHierarchyByPosition(position);
    
    const newUser: StoredUser = {
        id: uuidv4(),
        email,
        password,
        fullName,
        position,
        hierarchyLevel: hierarchy.level,
        isActive: true,
        needsApproval: true, // Novo usuário sempre precisa de aprovação inicial
        approvedModules: {},
        createdAt: new Date().toISOString(),
        storeIds,
        canApproveUpToLevel: hierarchy.canApproveUpToLevel,
        canDeleteUsers: false,
        canUseChat: true,
        canManageModules: false,
        canManageUsers: false,
    };
    
    saveAllUsersToStorage([...storedUsers, newUser]);
    logAction(newUser, "REGISTER", { email, position, storeIds });
    loadAllData();
    
    sonnerToast.success("Cadastro realizado!", {
      description: "Faça login para solicitar acesso aos módulos.",
    });
  };
  
  const createEmployee = async (data: Omit<User, 'id' | 'createdAt' | 'isActive' | 'needsApproval' | 'approvedModules' | 'hierarchyLevel'> & { password: string }) => {
    if (!user) throw new Error("Apenas usuários autenticados podem criar colaboradores.");

    const storedUsers = getAllUsersFromStorage();
    if (storedUsers.some(u => u.email === data.email)) {
        sonnerToast.error("Erro ao criar colaborador", { description: "Este email já está em uso." });
        throw new Error("Email already in use");
    }
    
    const hierarchy = getHierarchyByPosition(data.position as Position);
    
    const newEmployee: StoredUser = {
        id: uuidv4(),
        email: data.email,
        password: data.password,
        fullName: data.fullName,
        position: data.position,
        hierarchyLevel: hierarchy.level,
        isActive: true,
        needsApproval: true,
        approvedModules: {},
        createdAt: new Date().toISOString(),
        storeIds: data.storeIds,
        canApproveUpToLevel: hierarchy.canApproveUpToLevel,
        canDeleteUsers: false,
        canUseChat: true,
        canManageModules: false,
        canManageUsers: false,
        
        // Dados Adicionais
        cpf: data.cpf,
        rg: data.rg,
        birthDate: data.birthDate,
        nationality: data.nationality,
        maritalStatus: data.maritalStatus,
        phone: data.phone,
        department: data.department,
        hireDate: data.hireDate,
        salary: data.salary,
        workload: data.workload,
        address: data.address,
        bankDetails: data.bankDetails,
        digitalSignature: data.digitalSignature,
        lgpdAccepted: data.lgpdAccepted,
    };
    
    saveAllUsersToStorage([...storedUsers, newEmployee]);
    logAction(user, "CREATE_EMPLOYEE", { email: data.email, position: data.position });
    loadAllData();
    
    sonnerToast.success("Colaborador criado com sucesso!", {
        description: "O colaborador deverá solicitar acesso aos módulos no Dashboard.",
    });
  };

  const updateProfile = async (userId: string, data: Partial<Pick<User, 'fullName'>>) => {
    if (!user) return;

    const storedUsers = getAllUsersFromStorage();
    const updatedUsers = storedUsers.map(u => u.id === userId ? { ...u, ...data } : u);
    
    saveAllUsersToStorage(updatedUsers);
    logAction(user, "UPDATE_PROFILE", { userId, data });
    loadAllData();
    
    sonnerToast.success("Perfil atualizado com sucesso!");
  };

  const updateUser = async (userId: string, data: Partial<User>) => {
    if (!user) return;

    const storedUsers = getAllUsersFromStorage();
    const updatedUsers = storedUsers.map(u => {
        if (u.id === userId) {
            const updatedUser = { ...u, ...data };
            // Recalcula o nível hierárquico se o cargo mudar
            if (data.position) {
                updatedUser.hierarchyLevel = getHierarchyByPosition(data.position).level;
            }
            return updatedUser;
        }
        return u;
    });
    
    saveAllUsersToStorage(updatedUsers);
    logAction(user, "UPDATE_USER", { userId, data });
    loadAllData();
    
    sonnerToast.success("Usuário atualizado com sucesso!");
  };

  const revokeModuleAccess = async (userId: string, moduleKey: ModuleKey) => {
    if (!user) return;

    const storedUsers = getAllUsersFromStorage();
    const updatedUsers = storedUsers.map(u => {
        if (u.id === userId) {
            const newApprovedModules = { ...u.approvedModules };
            delete newApprovedModules[moduleKey];
            return { ...u, approvedModules: newApprovedModules };
        }
        return u;
    });
    
    saveAllUsersToStorage(updatedUsers);
    logAction(user, "REVOKE_MODULE_ACCESS", { userId, moduleKey });
    loadAllData();
    sonnerToast.success(`Acesso ao módulo ${MODULES[moduleKey].name} revogado.`);
  };

  const updateModulePermissions = async (userId: string, moduleKey: ModuleKey, permissions: string[]) => {
    if (!user) return;

    const storedUsers = getAllUsersFromStorage();
    const updatedUsers = storedUsers.map(u => {
        if (u.id === userId) {
            const newApprovedModules = { 
                ...u.approvedModules, 
                [moduleKey]: permissions as PermissionLevel[]
            };
            return { ...u, approvedModules: newApprovedModules };
        }
        return u;
    });
    
    saveAllUsersToStorage(updatedUsers);
    logAction(user, "UPDATE_MODULE_PERMISSIONS", { userId, moduleKey, permissions });
    loadAllData();
    sonnerToast.success(`Permissões do módulo ${MODULES[moduleKey].name} atualizadas.`);
  };

  const requestAccess = async (modules: RequestedModule[], justification: string) => {
    if (!user) return;

    const storedRequests = getAllRequestsFromStorage();
    
    const newRequest: AccessRequest = {
      id: uuidv4(),
      userId: user.id,
      requestedModules: modules,
      justification,
      status: "pending",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    saveAllRequestsToStorage([...storedRequests, newRequest]);
    logAction(user, "REQUEST_ACCESS", { modules, justification });
    loadAllData();
    sonnerToast.success("Solicitação de acesso enviada para aprovação.");
  };

  const approveRequest = async (requestId: string, approvedModules: ApprovedModules) => {
    if (!user) return;

    const storedRequests = getAllRequestsFromStorage();
    const requestIndex = storedRequests.findIndex(r => r.id === requestId);
    if (requestIndex === -1) return;
    
    const targetUserId = storedRequests[requestIndex].userId;
    
    // 1. Atualiza o status da requisição
    storedRequests[requestIndex] = {
        ...storedRequests[requestIndex],
        status: "approved",
        approvedBy: user.id,
        updatedAt: new Date().toISOString(),
    };
    saveAllRequestsToStorage(storedRequests);

    // 2. Atualiza o perfil do usuário com os novos módulos e remove a flag needs_approval
    const storedUsers = getAllUsersFromStorage();
    const updatedUsers = storedUsers.map(u => {
        if (u.id === targetUserId) {
            const finalApprovedModules = { ...u.approvedModules, ...approvedModules };
            return { ...u, needsApproval: false, approvedModules: finalApprovedModules };
        }
        return u;
    });
    saveAllUsersToStorage(updatedUsers);

    logAction(user, "APPROVE_ACCESS_REQUEST", { requestId, approvedModules });
    loadAllData();
    sonnerToast.success("Solicitação de acesso aprovada e módulos liberados.");
  };

  const rejectRequest = async (requestId: string) => {
    if (!user) return;

    const storedRequests = getAllRequestsFromStorage();
    const requestIndex = storedRequests.findIndex(r => r.id === requestId);
    if (requestIndex === -1) return;
    
    // 1. Atualiza o status da requisição
    storedRequests[requestIndex] = {
        ...storedRequests[requestIndex],
        status: "rejected",
        approvedBy: user.id,
        updatedAt: new Date().toISOString(),
    };
    saveAllRequestsToStorage(storedRequests);

    logAction(user, "REJECT_ACCESS_REQUEST", { requestId });
    loadAllData();
    sonnerToast.warning("Solicitação de acesso rejeitada.");
  };

  // --- Store Actions ---

  const addStore = async (storeData: Omit<Store, "id" | "operatingHours"> & { operatingHours?: Store['operatingHours'] }) => {
    if (!user || user.position !== 'CEO') return;

    const storedStores = getAllStoresFromStorage();
    const newStore: Store = {
        id: uuidv4(),
        ...storeData,
        operatingHours: storeData.operatingHours || initializeStore(storeData as any).operatingHours,
    };
    
    saveAllStoresToStorage([...storedStores, newStore]);
    logAction(user, "ADD_STORE", { storeName: storeData.name });
    loadAllData();
    sonnerToast.success("Loja adicionada com sucesso!");
  };

  const updateStore = async (storeId: string, storeData: Partial<Omit<Store, "id">>) => {
    if (!user || user.position !== 'CEO') return;

    const storedStores = getAllStoresFromStorage();
    const updatedStores = storedStores.map(s => s.id === storeId ? { ...s, ...storeData } : s);
    
    saveAllStoresToStorage(updatedStores);
    logAction(user, "UPDATE_STORE", { storeId, storeName: storeData.name });
    loadAllData();
    sonnerToast.success("Loja atualizada com sucesso!");
  };

  const deleteStore = async (storeId: string) => {
    if (!user || user.position !== 'CEO') return;

    const storedStores = getAllStoresFromStorage();
    const filteredStores = storedStores.filter(s => s.id !== storeId);
    
    saveAllStoresToStorage(filteredStores);
    logAction(user, "DELETE_STORE", { storeId });
    loadAllData();
    sonnerToast.success("Loja deletada com sucesso!");
  };
  
  // --- Position Actions ---
  
  const addPosition = async (position: Position) => {
    if (!user || user.position !== 'CEO') return;
    
    const storedPositions = getPositionsFromStorage();
    if (storedPositions.includes(position)) {
        sonnerToast.error("Erro", { description: "Este cargo já existe." });
        return;
    }
    
    const newPositions = [...storedPositions, position];
    savePositionsToStorage(newPositions);
    logAction(user, "ADD_POSITION", { position });
    loadAllData();
    sonnerToast.success(`Cargo "${position}" criado com sucesso.`);
  };

  // --- Deletion Actions (Mocked) ---

  const initiateUserDeletion = async (targetUserId: string) => {
    if (!user || !user.canDeleteUsers) return;
    
    const storedDeletionRequests = getAllDeletionRequestsFromStorage();
    
    const newRequest: DeletionRequest = {
        id: uuidv4(),
        targetUserId,
        requesterId: user.id,
        status: "pending_ceo_approval",
        createdAt: new Date().toISOString(),
    };
    
    saveAllDeletionRequestsToStorage([...storedDeletionRequests, newRequest]);
    logAction(user, "INITIATE_DELETION", { targetUserId });
    loadAllData();
    sonnerToast.info("Solicitação de exclusão enviada para aprovação do CEO.");
  };

  const approveUserDeletion = async (requestId: string) => {
    if (!user || user.position !== 'CEO') return;
    
    const storedDeletionRequests = getAllDeletionRequestsFromStorage();
    const requestIndex = storedDeletionRequests.findIndex(r => r.id === requestId);
    if (requestIndex === -1) return;
    
    // Move para a próxima etapa de confirmação
    storedDeletionRequests[requestIndex] = {
        ...storedDeletionRequests[requestIndex],
        status: "pending_final_confirmation",
    };
    
    saveAllDeletionRequestsToStorage(storedDeletionRequests);
    logAction(user, "APPROVE_DELETION_CEO", { requestId });
    loadAllData();
    sonnerToast.success("Exclusão aprovada pelo CEO. Aguardando confirmação final.");
  };

  const rejectUserDeletion = async (requestId: string) => {
    if (!user || (user.position !== 'CEO' && !user.canDeleteUsers)) return;
    
    const storedDeletionRequests = getAllDeletionRequestsFromStorage();
    const requestIndex = storedDeletionRequests.findIndex(r => r.id === requestId);
    if (requestIndex === -1) return;
    
    storedDeletionRequests[requestIndex] = {
        ...storedDeletionRequests[requestIndex],
        status: "rejected",
    };
    
    saveAllDeletionRequestsToStorage(storedDeletionRequests);
    logAction(user, "REJECT_DELETION", { requestId });
    loadAllData();
    sonnerToast.warning("Solicitação de exclusão rejeitada.");
  };

  const confirmFinalDeletion = async (requestId: string) => {
    if (!user || !user.canDeleteUsers || user.position === 'CEO') return;
    
    const storedDeletionRequests = getAllDeletionRequestsFromStorage();
    const requestIndex = storedDeletionRequests.findIndex(r => r.id === requestId);
    if (requestIndex === -1) return;
    
    const targetUserId = storedDeletionRequests[requestIndex].targetUserId;
    
    // 1. Deleta o usuário
    const storedUsers = getAllUsersFromStorage();
    const filteredUsers = storedUsers.filter(u => u.id !== targetUserId);
    saveAllUsersToStorage(filteredUsers);
    
    // 2. Marca a requisição como completa
    storedDeletionRequests[requestIndex] = {
        ...storedDeletionRequests[requestIndex],
        status: "completed",
    };
    saveAllDeletionRequestsToStorage(storedDeletionRequests);
    
    logAction(user, "CONFIRM_FINAL_DELETION", { targetUserId });
    loadAllData();
    sonnerToast.success("Usuário excluído permanentemente.");
  };

  const deleteUserImmediately = async (targetUserId: string) => {
    if (!user || user.position !== 'CEO') return;

    const storedUsers = getAllUsersFromStorage();
    const filteredUsers = storedUsers.filter(u => u.id !== targetUserId);
    saveAllUsersToStorage(filteredUsers);
    
    logAction(user, "DELETE_USER_IMMEDIATELY", { targetUserId });
    loadAllData();
    sonnerToast.success(`Usuário excluído imediatamente.`);
  };


  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        login,
        register,
        createEmployee,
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
        positions,
        addPosition,
        logout,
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