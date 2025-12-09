import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { User, AccessRequest, DeletionRequest, Position, RequestedModule, ApprovedModules, ModuleKey, PermissionLevel } from "@/types/auth";
import { toast } from "@/hooks/use-toast";
import { toast as sonnerToast } from "sonner";
import { logAction } from "@/lib/logger";
import { Store, INITIAL_STORES, initializeStore } from "@/lib/stores";
import { getHierarchyByPosition, HIERARCHY_LEVELS, MODULES } from "@/lib/hierarchy";
import { supabase } from "@/lib/supabase";
import { syncEngine } from "@/lib/syncEngine";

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
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const CACHE_KEYS = {
  USERS: "cache_users",
  STORES: "cache_stores",
  REQUESTS: "cache_requests",
  DELETION_REQUESTS: "cache_deletion_requests",
  POSITIONS: "cache_positions",
  CURRENT_USER: "auth_current_user", // Keep for session persistence
};

// Helper function to map snake_case DB response to camelCase User type
const mapDbUserToAppUser = (dbUser: any): User => ({
    id: dbUser.id,
    email: dbUser.email,
    fullName: dbUser.full_name,
    position: dbUser.position,
    hierarchyLevel: dbUser.hierarchy_level,
    isActive: dbUser.is_active,
    needsApproval: dbUser.needs_approval,
    approvedModules: dbUser.approved_modules || {},
    createdAt: dbUser.created_at,
    storeIds: dbUser.store_ids || [],
    canApproveUpToLevel: dbUser.can_approve_up_to_level,
    canUseChat: dbUser.can_use_chat,
    canManageModules: dbUser.can_manage_modules,
    canManageUsers: dbUser.can_manage_users,
    canDeleteUsers: dbUser.can_delete_users,
    cpf: dbUser.cpf,
    rg: dbUser.rg,
    birthDate: dbUser.birth_date,
    nationality: dbUser.nationality,
    maritalStatus: dbUser.marital_status,
    phone: dbUser.phone,
    department: dbUser.department,
    hireDate: dbUser.hire_date,
    salary: dbUser.salary,
    workload: dbUser.workload,
    address: dbUser.address,
    bankDetails: dbUser.bank_details,
    digitalSignature: dbUser.digital_signature,
    lgpdAccepted: dbUser.lgpd_accepted,
    // Include password for manual validation in login
    password: dbUser.password, 
});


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

  // --- Data Loading with Offline Support ---

  const loadData = useCallback(async () => {
    // 1. Stores
    try {
      const { data, error } = await supabase.from('stores').select('*');
      if (error) throw error;
      
      let loadedStores = data as Store[];

      // If no stores are loaded, initialize default ones and sync them
      if (loadedStores.length === 0 && INITIAL_STORES.length > 0) {
        sonnerToast.info("Inicializando lojas padrão...");
        const initialStores = INITIAL_STORES.map(s => {
            // Mapeia para o formato snake_case esperado pelo DB, incluindo os novos campos
            const newStore = { 
                id: Math.random().toString(36).substr(2, 9),
                name: s.name,
                cnpj: s.cnpj,
                phone: s.phone,
                email: s.email,
                address: s.address,
                employee_count: s.employeeCount,
                operating_hours: initializeStore(s).operatingHours,
                is_active: true,
            };
            syncEngine.addToQueue('stores', 'CREATE', newStore);
            return { ...initializeStore(s), id: newStore.id } as Store;
        });
        loadedStores = initialStores;
      }

      setStores(loadedStores);
      localStorage.setItem(CACHE_KEYS.STORES, JSON.stringify(loadedStores));
    } catch (e) {
      console.warn("Offline/Error loading stores, using cache", e);
      const cached = localStorage.getItem(CACHE_KEYS.STORES);
      if (cached) setStores(JSON.parse(cached));
      else if (INITIAL_STORES.length > 0) {
        // Fallback to local seed if cache is empty and online failed
        const initialStores = INITIAL_STORES.map(s => ({ ...initializeStore(s), id: Math.random().toString(36).substr(2, 9) })) as Store[];
        setStores(initialStores);
      }
    }

    // 2. Users
    try {
      const { data, error } = await supabase.from('users').select('*');
      if (error) throw error;
      // Map snake_case to camelCase
      const users = data.map(mapDbUserToAppUser);
      setAllUsers(users);
      localStorage.setItem(CACHE_KEYS.USERS, JSON.stringify(users));

      // Sync current user if data changed
      if (user) {
        const updatedCurrentUser = users.find(u => u.id === user.id);
        if (updatedCurrentUser) {
           // Compare critical fields to avoid unnecessary re-renders loop if we were using useEffect dependencies poorly,
           // but here we are inside loadData which is called periodically.
           // We'll update the user state to match DB
           if (JSON.stringify(updatedCurrentUser.approvedModules) !== JSON.stringify(user.approvedModules) || 
               updatedCurrentUser.isActive !== user.isActive ||
               updatedCurrentUser.position !== user.position) {
             console.log("Syncing current user data from DB...");
             setUser(updatedCurrentUser);
             localStorage.setItem(CACHE_KEYS.CURRENT_USER, JSON.stringify(updatedCurrentUser));
           }
        }
      }
    } catch (e) {
      console.warn("Offline/Error loading users", e);
      const cached = localStorage.getItem(CACHE_KEYS.USERS);
      if (cached) setAllUsers(JSON.parse(cached));
    }

    // 3. Requests
    try {
      const { data, error } = await supabase.from('access_requests').select('*');
      if (error) throw error;
      const requests = data.map(r => ({
        id: r.id,
        userId: r.user_id,
        requestedModules: r.requested_modules,
        justification: r.justification,
        status: r.status,
        approvedBy: r.approved_by,
        createdAt: r.created_at,
        updatedAt: r.updated_at
      })) as AccessRequest[];
      setAllRequests(requests);
      setPendingRequests(requests.filter((r) => r.status === "pending"));
      localStorage.setItem(CACHE_KEYS.REQUESTS, JSON.stringify(requests));
    } catch (e) {
      console.warn("Offline/Error loading requests", e);
      const cached = localStorage.getItem(CACHE_KEYS.REQUESTS);
      if (cached) {
        const requests = JSON.parse(cached);
        setAllRequests(requests);
        setPendingRequests(requests.filter((r: AccessRequest) => r.status === "pending"));
      }
    }

    // 4. Deletion Requests
    try {
      const { data, error } = await supabase.from('deletion_requests').select('*');
      if (error) throw error;
      const requests = data.map(r => ({
        id: r.id,
        status: r.status,
        targetUserId: r.target_user_id,
        requesterId: r.requester_id,
        createdAt: r.created_at
      })) as DeletionRequest[];

      setAllDeletionRequests(requests);
      setDeletionRequests(requests.filter(r => r.status === 'pending_ceo_approval'));
      localStorage.setItem(CACHE_KEYS.DELETION_REQUESTS, JSON.stringify(requests));
    } catch (e) {
      console.warn("Offline loading deletion requests", e);
      const cached = localStorage.getItem(CACHE_KEYS.DELETION_REQUESTS);
      if (cached) {
        const requests = JSON.parse(cached);
        setAllDeletionRequests(requests);
        setDeletionRequests(requests.filter((r: DeletionRequest) => r.status === 'pending_ceo_approval'));
      }
    }

    // 5. Positions (Usually static, but let's keep the logic)
    const defaultPositions = HIERARCHY_LEVELS.map(h => h.position);
    setPositions(defaultPositions);

  }, []);


  useEffect(() => {
    // Initial Load
    const savedUserJson = localStorage.getItem(CACHE_KEYS.CURRENT_USER);
    if (savedUserJson) setUser(JSON.parse(savedUserJson));
    loadData();

    // Subscribe to realtime changes? 
    // Allowing SyncEngine to handle writes, but for reads we can poll or subscribe.
    // For simplicity in this migration, let's poll every minute or assume local updates reflect in UI immediately.
    const interval = setInterval(loadData, 60000);
    return () => clearInterval(interval);
  }, [loadData]);

  // Update requests to confirm filtering when user changes or requests change
  useEffect(() => {
    if (user && allDeletionRequests.length > 0) {
      setRequestsToConfirm(allDeletionRequests.filter(r => r.status === 'pending_final_confirmation' && r.requesterId === user.id));
    }
  }, [user, allDeletionRequests]);


  // --- Actions ---

  const login = async (email: string, password: string) => {
    // Fetch user from DB (or Cache)
    let foundUser: User | undefined;

    // Try online first
    try {
      const { data, error } = await supabase.from('users').select('*').eq('email', email).single();
      if (error && error.code !== 'PGRST116') { // PGRST116 is 'no rows found'
          // If it's a 406 or other error, throw it unless it's a known RLS/no-row issue
          // We rely on the RLS fix to prevent 406 here.
          if (error.code) console.error("Supabase query error:", error);
      }
      
      if (data) {
        foundUser = mapDbUserToAppUser(data);
      }
    } catch (e) {
      console.warn("Offline login attempt", e);
      // Fallback to allUsers cache
      foundUser = allUsers.find(u => u.email === email);
    }

    if (!foundUser) {
      // Special case: Initial CEO creation if DB is empty?
      // Logic from original code: if users array is empty, create CEO.
      // We can do this check via the `allUsers` state.
      if (allUsers.length === 0 && email === 'ceo@ceo.com.br' && password === '123') {
        // Limpa a fila de sincronização antes de tentar criar o CEO novamente
        syncEngine.clearQueue(); 
        // Create CEO locally and sync
        await register('ceo@ceo.com.br', '123', 'Admin CEO', 'CEO', []);
        return login('ceo@ceo.com.br', '123'); // Recursive call to login after creation
      }

      toast({ title: "Erro no login", description: "Usuário não encontrado", variant: "destructive" });
      throw new Error("Usuário não encontrado");
    }

    if ((foundUser as any).password !== password) {
      toast({ title: "Erro no login", description: "Senha incorreta", variant: "destructive" });
      throw new Error("Senha incorreta");
    }

    if (!foundUser.isActive) {
      toast({ title: "Acesso negado", description: "Usuário inativo", variant: "destructive" });
      throw new Error("Usuário inativo");
    }

    const { password: _, ...userWithoutPassword } = foundUser as any;
    setUser(userWithoutPassword);
    localStorage.setItem(CACHE_KEYS.CURRENT_USER, JSON.stringify(userWithoutPassword));
    logAction(userWithoutPassword, "LOGIN");
    sonnerToast.success("Login realizado!", { description: `Bem-vindo, ${foundUser.fullName}` });
  };

  const logout = () => {
    if (user) logAction(user, "LOGOUT");
    setUser(null);
    localStorage.removeItem(CACHE_KEYS.CURRENT_USER);
    sonnerToast.info("Logout realizado");
  };

  const register = async (email: string, password: string, fullName: string, position: Position, storeIds: string[]) => {
    // Check for existing user (using cache for speed/offline)
    if (allUsers.find(u => u.email === email)) {
      toast({ title: "Erro", description: "Email já cadastrado", variant: "destructive" });
      throw new Error("Email já cadastrado");
    }

    const hierarchy = getHierarchyByPosition(position);
    const newUser = {
      id: Math.random().toString(36).substr(2, 9), // Temp ID, or let DB generate UUID? Supabase uses UUID by default but our schema says text. Let's stick to generating IDs to keep offline easier (so we know the ID before sync).
      email,
      full_name: fullName,
      position,
      hierarchy_level: hierarchy.level,
      is_active: true,
      needs_approval: position !== "CEO",
      approved_modules: position === "CEO" ? Object.keys(MODULES).reduce((acc, k) => ({ ...acc, [k]: ['FULL'] }), {}) : {},
      created_at: new Date().toISOString(),
      store_ids: storeIds,
      can_use_chat: true,
      can_manage_modules: position === "CEO",
      can_manage_users: position === "CEO",
      can_delete_users: position === "CEO",
      password,
    };

    // Optimistic Update
    const mappedUser = mapDbUserToAppUser(newUser);

    setAllUsers([...allUsers, mappedUser]);

    // Add to Sync Queue
    await syncEngine.addToQueue('users', 'CREATE', newUser);

    if (position === "CEO") {
      // Auto login if it's the first user/CEO
      // login logic...
    }

    sonnerToast.success("Cadastro realizado!");
  };

  const createEmployee = async (data: any) => {
    // Similar to register but for employees
    if (allUsers.find(u => u.email === data.email)) {
      sonnerToast.error("Email já cadastrado");
      throw new Error("Email já cadastrado");
    }
    const hierarchy = getHierarchyByPosition(data.position as Position);
    const newEmployee = {
      id: Math.random().toString(36).substr(2, 9),
      email: data.email,
      full_name: data.fullName,
      position: data.position,
      hierarchy_level: hierarchy.level,
      is_active: true,
      needs_approval: false,
      approved_modules: {},
      created_at: new Date().toISOString(),
      password: data.password,
      // Map all HR fields to snake_case for DB
      cpf: data.cpf,
      rg: data.rg,
      birth_date: data.birthDate,
      nationality: data.nationality,
      marital_status: data.maritalStatus,
      phone: data.phone,
      department: data.department,
      hire_date: data.hireDate,
      salary: data.salary,
      workload: data.workload,
      address: data.address,
      bank_details: data.bankDetails,
      digital_signature: data.digitalSignature,
      lgpd_accepted: data.lgpdAccepted,
      store_ids: data.storeIds || [],
      can_use_chat: true,
      can_manage_modules: false,
      can_manage_users: false
    };

    const mappedEmployee = mapDbUserToAppUser(newEmployee); // Use helper for mapping
    setAllUsers([...allUsers, mappedEmployee]);

    await syncEngine.addToQueue('users', 'CREATE', newEmployee);
    sonnerToast.success("Colaborador criado com sucesso!");
  };

  // -- Helper for generic updates --
  const updateUser = async (userId: string, data: Partial<User>) => {
    // Map back to snake_case for DB
    const dbData: any = {};
    if (data.fullName) dbData.full_name = data.fullName;
    if (data.storeIds) dbData.store_ids = data.storeIds;
    if (data.approvedModules) dbData.approved_modules = data.approvedModules;
    if (data.isActive !== undefined) dbData.is_active = data.isActive;
    if (data.hierarchyLevel !== undefined) dbData.hierarchy_level = data.hierarchyLevel;
    if (data.position) dbData.position = data.position;
    if (data.canApproveUpToLevel !== undefined) dbData.can_approve_up_to_level = data.canApproveUpToLevel;
    if (data.canDeleteUsers !== undefined) dbData.can_delete_users = data.canDeleteUsers;
    if (data.canUseChat !== undefined) dbData.can_use_chat = data.canUseChat;
    if (data.canManageModules !== undefined) dbData.can_manage_modules = data.canManageModules;
    if (data.canManageUsers !== undefined) dbData.can_manage_users = data.canManageUsers;
    // ... map other fields dynamically or manually

    // Optimistic
    setAllUsers(prev => prev.map(u => u.id === userId ? { ...u, ...data } : u));
    if (user && user.id === userId) setUser({ ...user, ...data });

    await syncEngine.addToQueue('users', 'UPDATE', { id: userId, ...dbData });
  };

  const updateProfile = async (userId: string, data: Partial<Pick<User, 'fullName'>>) => {
    await updateUser(userId, data);
    sonnerToast.success("Perfil atualizado");
  };

  // --- Requests ---
  const requestAccess = async (modules: RequestedModule[], justification: string) => {
    if (!user) return;
    const newRequest = {
      id: Math.random().toString(36).substr(2, 9),
      user_id: user.id,
      requested_modules: modules,
      justification,
      status: 'pending',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    // Optimistic
    const mappedRequest = {
      id: newRequest.id,
      userId: user.id,
      requestedModules: modules,
      justification,
      status: 'pending',
      createdAt: newRequest.created_at,
      updatedAt: newRequest.updated_at
    } as AccessRequest;

    setAllRequests([...allRequests, mappedRequest]);
    setPendingRequests([...pendingRequests, mappedRequest]);

    if (user.needsApproval) {
      const updatedUser = { needsApproval: false };
      setUser({ ...user, ...updatedUser });
      updateUser(user.id, updatedUser);
    }

    await syncEngine.addToQueue('access_requests', 'CREATE', newRequest);
    sonnerToast.info("Solicitação enviada!");
  };

  const approveRequest = async (requestId: string, approvedModules: ApprovedModules) => {
    if (!user) return;
    const request = allRequests.find(r => r.id === requestId);
    if (!request) return;

    // 1. Update Request
    await syncEngine.addToQueue('access_requests', 'UPDATE', {
      id: requestId,
      status: 'approved',
      approved_by: user.id,
      updated_at: new Date().toISOString()
    });

    // 2. Update User Perms
    const targetUser = allUsers.find(u => u.id === request.userId);
    if (targetUser) {
      const newModules = { ...targetUser.approvedModules, ...approvedModules };
      await updateUser(targetUser.id, { approvedModules: newModules });
    }

    // Optimistic UI updates manually
    setAllRequests(prev => prev.map(r => r.id === requestId ? { ...r, status: 'approved', approvedBy: user.id } : r));
    setPendingRequests(prev => prev.filter(r => r.id !== requestId));

    sonnerToast.success("Solicitação aprovada");
  };

  const rejectRequest = async (requestId: string) => {
    if (!user) return;
    await syncEngine.addToQueue('access_requests', 'UPDATE', {
      id: requestId,
      status: 'rejected',
      approved_by: user.id,
      updated_at: new Date().toISOString()
    });
    setAllRequests(prev => prev.map(r => r.id === requestId ? { ...r, status: 'rejected', approvedBy: user.id } : r));
    setPendingRequests(prev => prev.filter(r => r.id !== requestId));
    sonnerToast.warning("Solicitação rejeitada");
  };

  // --- Permissions Management ---
  const revokeModuleAccess = async (userId: string, moduleKey: ModuleKey) => {
    const targetUser = allUsers.find(u => u.id === userId);
    if (!targetUser) return;

    const newModules = { ...targetUser.approvedModules };
    delete newModules[moduleKey];

    await updateUser(userId, { approvedModules: newModules });
    sonnerToast.warning(`Acesso ao módulo revogado.`);
  };

  const updateModulePermissions = async (userId: string, moduleKey: ModuleKey, permissions: string[]) => {
    const targetUser = allUsers.find(u => u.id === userId);
    if (!targetUser) return;

    const newModules = { ...targetUser.approvedModules };
    if (permissions.length > 0) {
      newModules[moduleKey] = permissions as any;
    } else {
      delete newModules[moduleKey];
    }

    await updateUser(userId, { approvedModules: newModules });
  };

  // --- Deletion Requests ---
  const initiateUserDeletion = async (targetUserId: string) => {
    if (!user) return;
    const newRequest = {
      id: Math.random().toString(36).substr(2, 9),
      target_user_id: targetUserId,
      requester_id: user.id,
      status: 'pending_ceo_approval',
      created_at: new Date().toISOString()
    };

    const mappedRequest: DeletionRequest = {
      id: newRequest.id,
      targetUserId,
      requesterId: user.id,
      status: 'pending_ceo_approval',
      createdAt: newRequest.created_at
    };

    setAllDeletionRequests([...allDeletionRequests, mappedRequest]);
    setDeletionRequests([...deletionRequests, mappedRequest]);

    await syncEngine.addToQueue('deletion_requests', 'CREATE', newRequest);
    sonnerToast.info("Solicitação de exclusão enviada");
  };

  const approveUserDeletion = async (requestId: string) => {
    await syncEngine.addToQueue('deletion_requests', 'UPDATE', { id: requestId, status: 'pending_final_confirmation' });
    setAllDeletionRequests(prev => prev.map(r => r.id === requestId ? { ...r, status: 'pending_final_confirmation' as any } : r));
    setDeletionRequests(prev => prev.filter(r => r.id !== requestId));
    sonnerToast.success("Solicitação de exclusão aprovada");
  };

  const rejectUserDeletion = async (requestId: string) => {
    await syncEngine.addToQueue('deletion_requests', 'UPDATE', { id: requestId, status: 'rejected' });
    setAllDeletionRequests(prev => prev.map(r => r.id === requestId ? { ...r, status: 'rejected' as any } : r));
    setDeletionRequests(prev => prev.filter(r => r.id !== requestId));
    sonnerToast.warning("Exclusão rejeitada");
  };

  const deleteUserImmediately = async (targetUserId: string) => {
    await syncEngine.addToQueue('users', 'DELETE', { id: targetUserId });
    setAllUsers(prev => prev.filter(u => u.id !== targetUserId));
    sonnerToast.success("Usuário excluído com sucesso!");
  };

  const confirmFinalDeletion = async (requestId: string) => {
    const request = allDeletionRequests.find(r => r.id === requestId);
    if (request) {
      await deleteUserImmediately(request.targetUserId);
      await syncEngine.addToQueue('deletion_requests', 'UPDATE', { id: requestId, status: 'completed' });
      setAllDeletionRequests(prev => prev.map(r => r.id === requestId ? { ...r, status: 'completed' as any } : r));
    }
  };


  // --- Stores ---
  const addStore = async (storeData: Omit<Store, "id" | "operatingHours"> & { operatingHours?: Store['operatingHours'] }) => {
    const newStore = {
      id: Math.random().toString(36).substr(2, 9),
      ...initializeStore(storeData),
      operatingHours: storeData.operatingHours || initializeStore(storeData).operatingHours,
    } as Store;
    
    // Mapeia para snake_case para o DB
    const dbStore = {
        id: newStore.id,
        name: newStore.name,
        cnpj: newStore.cnpj,
        phone: newStore.phone,
        email: newStore.email,
        address: newStore.address,
        employee_count: newStore.employeeCount,
        operating_hours: newStore.operatingHours,
        is_active: true,
    };

    setStores([...stores, newStore]);
    await syncEngine.addToQueue('stores', 'CREATE', dbStore);
    sonnerToast.success("Loja adicionada com sucesso!");
  };

  const updateStore = async (storeId: string, storeData: Partial<Omit<Store, "id">>) => {
    setStores(prev => prev.map(s => s.id === storeId ? { ...s, ...storeData } : s));
    
    // Mapeia para snake_case para o DB
    const dbData: any = { id: storeId };
    if (storeData.name) dbData.name = storeData.name;
    if (storeData.cnpj) dbData.cnpj = storeData.cnpj;
    if (storeData.phone) dbData.phone = storeData.phone;
    if (storeData.email) dbData.email = storeData.email;
    if (storeData.address) dbData.address = storeData.address;
    if (storeData.employeeCount !== undefined) dbData.employee_count = storeData.employeeCount;
    if (storeData.operatingHours) dbData.operating_hours = storeData.operatingHours;
    
    await syncEngine.addToQueue('stores', 'UPDATE', dbData);
    sonnerToast.success("Loja atualizada com sucesso!");
  };

  const deleteStore = async (storeId: string) => {
    setStores(prev => prev.filter(s => s.id !== storeId));
    await syncEngine.addToQueue('stores', 'DELETE', { id: storeId });
    sonnerToast.warning("Loja removida do sistema.");
  };

  const addPosition = async (position: Position) => {
    // Positions are handled in code (HIERARCHY_LEVELS), but if we want to dynamic add, we should probably add to a 'positions' table
    // For now, since schema didn't have positions table, let's assume it's just local logic or unimplemented fully in DB for now
    // Original logic used localStorage. Let's create a 'settings' entry or similar if needed.
    // For this migration, I'll just keep local state
    setPositions(prev => [...prev, position]);
    // In a real app, I'd create a positions table.
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        login,
        register,
        createEmployee,
        logout,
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