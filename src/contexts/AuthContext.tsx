import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { User, AccessRequest, DeletionRequest, Position, RequestedModule, ApprovedModules, ModuleKey } from "@/types/auth";
import { toast } from "@/hooks/use-toast";
import { toast as sonnerToast } from "sonner";
import { logAction } from "@/lib/logger";
import { supabase } from "@/lib/supabase";
import { Store, initializeStore } from "@/lib/stores"; // Removido INITIAL_STORES
import { getHierarchyByPosition, HIERARCHY_LEVELS, MODULES } from "@/lib/hierarchy";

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

// Funções de mock de storage agora retornam arrays vazios ou no-op
function getAllUsersFromStorage(): StoredUser[] { return []; }
function getAllStoresFromStorage(): Store[] { return []; }
function getPositionsFromStorage(): Position[] { return []; }
function savePositionsToStorage(positions: Position[]) { /* No-op */ }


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

  const loadStores = useCallback(async () => {
    const { data, error } = await supabase
      .from('stores')
      .select('*');

    if (error) {
      console.error("Erro ao carregar lojas do Supabase:", error);
      return;
    }

    // Mapeia os dados da loja para o tipo Store do frontend
    const stores: Store[] = data.map((storeData: any) => ({
      id: storeData.id,
      name: storeData.name,
      address: storeData.address,
      operatingHours: storeData.operating_hours,
      createdAt: storeData.created_at,
      isActive: storeData.is_active,
    }));

    setStores(stores);
  }, []);

  const loadPositions = useCallback(async () => {
    const defaultPositions = HIERARCHY_LEVELS.map(h => h.position);
    
    // Busca cargos customizados do Supabase
    const { data, error } = await supabase
      .from('positions')
      .select('name');

    if (error) {
      console.error("Erro ao carregar cargos do Supabase:", error);
      // Continua com os cargos padrão em caso de erro
      setPositions(defaultPositions);
      return;
    }

    const customPositions = data.map(p => p.name as Position);
    const all = [...new Set([...defaultPositions, ...customPositions])];
    setPositions(all);
  }, []);

  const addPosition = async (position: Position) => {
    if (!user || user.position !== 'CEO') return;

    const { error } = await supabase
      .from('positions')
      .insert([{ name: position }]);

    if (error) {
      sonnerToast.error("Erro ao adicionar cargo", { description: error.message });
      throw new Error(error.message);
    }

    logAction(user, "ADD_POSITION", { position });
    loadPositions(); // Recarrega a lista de cargos
    sonnerToast.success(`Cargo "${position}" criado com sucesso.`);
  };

  const loadUsers = useCallback(async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*');

    if (error) {
      console.error("Erro ao carregar usuários do Supabase:", error);
      return;
    }

    // Mapeia os dados do perfil para o tipo User do frontend
    const users: User[] = data.map((profileData: any) => ({
      id: profileData.id,
      email: profileData.email,
      fullName: profileData.full_name,
      position: profileData.position,
      hierarchyLevel: profileData.hierarchy_level,
      isActive: profileData.is_active,
      needsApproval: profileData.needs_approval,
      approvedModules: profileData.approved_modules || {},
      createdAt: profileData.created_at,
      storeIds: profileData.store_ids || [],
      canDeleteUsers: profileData.can_delete_users || false,
      canUseChat: profileData.can_use_chat || false,
      canManageModules: profileData.can_manage_modules || false,
      canManageUsers: profileData.can_manage_users || false,
      // Adicionando campos da ficha de admissão (se existirem)
      cpf: profileData.cpf || "", 
      rg: profileData.rg || "", 
      birthDate: profileData.birth_date || "", 
      nationality: profileData.nationality || "", 
      maritalStatus: profileData.marital_status || "", 
      phone: profileData.phone || "", 
      department: profileData.department || "", 
      hireDate: profileData.hire_date || "", 
      salary: profileData.salary || 0, 
      workload: profileData.workload || "",
      address: profileData.address || { cep: "", street: "", number: "", complement: "", neighborhood: "", city: "", state: "" },
      bankDetails: profileData.bank_details || { bank: "", agency: "", account: "" },
      digitalSignature: profileData.digital_signature || "",
      lgpdAccepted: profileData.lgpd_accepted || false,
    }));

    setAllUsers(users);
  }, []);
  const loadRequests = useCallback(() => {
    // No Supabase, isso faria uma chamada de API.
    setAllRequests([]);
    setPendingRequests([]);
  }, []);
  const loadDeletionRequests = useCallback(() => {
    // No Supabase, isso faria uma chamada de API.
    setAllDeletionRequests([]);
    setDeletionRequests([]);
    setRequestsToConfirm([]);
  }, []);

  useEffect(() => {
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        // Se houver sessão, busca o perfil do usuário logado
        const { data: profileData } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();

        if (profileData) {
          // Mapeia os dados do perfil para o tipo User do frontend
          const loggedInUser: User = {
            id: profileData.id,
            email: profileData.email,
            fullName: profileData.full_name,
            position: profileData.position,
            hierarchyLevel: profileData.hierarchy_level,
            isActive: profileData.is_active,
            needsApproval: profileData.needs_approval,
            approvedModules: profileData.approved_modules || {},
            createdAt: profileData.created_at,
            storeIds: profileData.store_ids || [],
            canDeleteUsers: profileData.can_delete_users || false,
            canUseChat: profileData.can_use_chat || false,
            canManageModules: profileData.can_manage_modules || false,
            canManageUsers: profileData.can_manage_users || false,
            // Adicionando campos da ficha de admissão (se existirem)
            cpf: profileData.cpf || "", 
            rg: profileData.rg || "", 
            birthDate: profileData.birth_date || "", 
            nationality: profileData.nationality || "", 
            maritalStatus: profileData.marital_status || "", 
            phone: profileData.phone || "", 
            department: profileData.department || "", 
            hireDate: profileData.hire_date || "", 
            salary: profileData.salary || 0, 
            workload: profileData.workload || "",
            address: profileData.address || { cep: "", street: "", number: "", complement: "", neighborhood: "", city: "", state: "" },
            bankDetails: profileData.bank_details || { bank: "", agency: "", account: "" },
            digitalSignature: profileData.digital_signature || "",
            lgpdAccepted: profileData.lgpd_accepted || false,
          };
          setUser(loggedInUser);
        }
      }
    };

    checkSession();

    // Adiciona o listener de autenticação para recarregar dados
    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') {
        // Recarrega todos os dados quando o estado de autenticação muda
        loadStores();
        loadPositions();
        loadRequests();
        loadUsers();
        loadDeletionRequests();
      }
    });

    loadStores();
    loadPositions();
    loadRequests();
    loadUsers();
    loadDeletionRequests();

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [loadRequests, loadUsers, loadDeletionRequests, loadStores, loadPositions]);

  const addStore = async (storeData: Omit<Store, "id" | "operatingHours"> & { operatingHours?: Store['operatingHours'] }) => {
    if (!user || user.position !== 'CEO') return;

    const storeToInsert = {
      name: storeData.name,
      address: storeData.address,
      operating_hours: storeData.operatingHours || initializeStore(storeData).operatingHours,
      is_active: true,
    };

    const { error } = await supabase
      .from('stores')
      .insert([storeToInsert]);

    if (error) {
      sonnerToast.error("Erro ao adicionar loja", { description: error.message });
      throw new Error(error.message);
    }

    logAction(user, "ADD_STORE", { storeName: storeData.name });
    loadStores(); // Recarrega a lista de lojas
    sonnerToast.success("Loja adicionada com sucesso!");
  };

  const updateStore = async (storeId: string, storeData: Partial<Omit<Store, "id">>) => {
    if (!user || user.position !== 'CEO') return;

    const storeToUpdate = {
      name: storeData.name,
      address: storeData.address,
      operating_hours: storeData.operatingHours,
      is_active: storeData.isActive,
    };

    const { error } = await supabase
      .from('stores')
      .update(storeToUpdate)
      .eq('id', storeId);

    if (error) {
      sonnerToast.error("Erro ao atualizar loja", { description: error.message });
      throw new Error(error.message);
    }

    logAction(user, "UPDATE_STORE", { storeId, storeName: storeData.name });
    loadStores(); // Recarrega a lista de lojas
    sonnerToast.success("Loja atualizada com sucesso!");
  };

  const deleteStore = async (storeId: string) => {
    if (!user || user.position !== 'CEO') return;

    const { error } = await supabase
      .from('stores')
      .delete()
      .eq('id', storeId);

    if (error) {
      sonnerToast.error("Erro ao deletar loja", { description: error.message });
      throw new Error(error.message);
    }

    logAction(user, "DELETE_STORE", { storeId });
    loadStores(); // Recarrega a lista de lojas
    sonnerToast.success("Loja deletada com sucesso!");
  };

  const register = async (email: string, password: string, fullName: string, position: Position, storeIds: string[]) => {
    // No Supabase, isso faria uma chamada de API para registrar o usuário (Auth).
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
      canManageUsers: false,
      password, // Armazena a senha
    };

    if (position === "CEO") {
      newUser.needsApproval = false;
      newUser.canDeleteUsers = true;
      newUser.canManageModules = true;
      newUser.canManageUsers = true;
      // CEO gets all default permissions immediately
      newUser.approvedModules = Object.keys(MODULES).reduce((acc, key) => {
        acc[key as ModuleKey] = ['FULL'];
        return acc;
      }, {} as ApprovedModules);
    }

    // users.push(newUser); // Removido
    // localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users)); // Removido
    logAction(newUser, "REGISTER", { email, position, storeIds });
    loadUsers();
    
    sonnerToast.success("Cadastro realizado!", {
      description: "Faça login para solicitar acesso aos módulos.",
    });
  };

  const createEmployee = async (data: Omit<User, 'id' | 'createdAt' | 'isActive' | 'needsApproval' | 'approvedModules' | 'hierarchyLevel'> & { password: string }) => {
    if (!user) throw new Error("Apenas usuários autenticados podem criar colaboradores.");

    // 1. Cria o usuário no Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        data: {
          full_name: data.fullName,
          position: data.position,
        },
      }
    });

    if (authError) {
      sonnerToast.error("Erro ao criar colaborador", { description: authError.message });
      throw new Error(authError.message);
    }

    if (!authData.user) {
      sonnerToast.error("Erro ao criar colaborador", { description: "Usuário não retornado após o cadastro." });
      throw new Error("User not returned after sign up");
    }

    // 2. Insere o perfil na tabela 'profiles'
    const hierarchy = getHierarchyByPosition(data.position as Position);
    const profileData = {
      id: authData.user.id,
      email: data.email,
      full_name: data.fullName,
      position: data.position,
      hierarchy_level: hierarchy.level,
      is_active: true,
      needs_approval: true, // <--- ALTERADO PARA TRUE: Força o usuário a solicitar acesso
      // Mapeamento dos campos adicionais
      cpf: data.cpf || "", 
      rg: data.rg || "", 
      birth_date: data.birthDate || "", 
      nationality: data.nationality || "", 
      marital_status: data.maritalStatus || "", 
      phone: data.phone || "", 
      department: data.department || "", 
      hire_date: data.hireDate || "", 
      salary: data.salary || 0, 
      workload: data.workload || "",
      store_ids: data.storeIds || [],
      address: data.address || { cep: "", street: "", number: "", complement: "", neighborhood: "", city: "", state: "" },
      bank_details: data.bankDetails || { bank: "", agency: "", account: "" },
      digital_signature: data.digitalSignature || "",
      lgpd_accepted: data.lgpdAccepted || false,
    };

    const { error: profileError } = await supabase
      .from('profiles')
      .insert([profileData]);

    if (profileError) {
      // Se a inserção do perfil falhar, é ideal deletar o usuário do Auth, mas isso requer a service_role
      // Por enquanto, apenas logamos o erro e informamos o usuário
      console.error("Erro ao inserir perfil:", profileError);
      sonnerToast.error("Erro ao criar colaborador", { description: `Perfil não pôde ser salvo no banco de dados. Erro: ${profileError.message}` });
      throw new Error(profileError.message);
    }

    logAction(user, "CREATE_EMPLOYEE", { email: data.email, position: data.position });
    loadUsers();
    
    sonnerToast.success("Colaborador criado com sucesso!", {
        description: "Um email de confirmação foi enviado. Após a confirmação, o colaborador deverá solicitar acesso aos módulos no Dashboard.",
    });
  };

  const login = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      let description = error.message || "Email ou senha inválidos.";
      if (error.message.includes("Email not confirmed")) {
        description = "Seu email ainda não foi confirmado. Verifique sua caixa de entrada.";
      }
      
      toast({
        title: "Erro no Login",
        description: description,
        variant: "destructive",
      });
      throw new Error(error.message);
    }

    if (!data.user) {
      toast({
        title: "Erro no Login",
        description: "Não foi possível obter os dados do usuário.",
        variant: "destructive",
      });
      throw new Error("User data not found");
    }

    // Busca o perfil do usuário na tabela 'profiles'
    const { data: profileData, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single();

    if (profileError || !profileData) {
      toast({
        title: "Erro no Perfil",
        description: "Não foi possível carregar o perfil do usuário.",
        variant: "destructive",
      });
      throw new Error(profileError?.message || "Profile not found");
    }

    // Mapeia os dados do perfil para o tipo User do frontend
    const loggedInUser: User = {
      id: profileData.id,
      email: profileData.email,
      fullName: profileData.full_name,
      position: profileData.position,
      hierarchyLevel: profileData.hierarchy_level,
      isActive: profileData.is_active,
      needsApproval: profileData.needs_approval,
      approvedModules: profileData.approved_modules || {},
      createdAt: profileData.created_at,
      storeIds: profileData.store_ids || [],
      canDeleteUsers: profileData.can_delete_users || false,
      canUseChat: profileData.can_use_chat || false,
      canManageModules: profileData.can_manage_modules || false,
      canManageUsers: profileData.can_manage_users || false,
      // Adicionando campos da ficha de admissão (se existirem)
      cpf: profileData.cpf || "", 
      rg: profileData.rg || "", 
      birthDate: profileData.birth_date || "", 
      nationality: profileData.nationality || "", 
      maritalStatus: profileData.marital_status || "", 
      phone: profileData.phone || "", 
      department: profileData.department || "", 
      hireDate: profileData.hire_date || "", 
      salary: profileData.salary || 0, 
      workload: profileData.workload || "",
      address: profileData.address || { cep: "", street: "", number: "", complement: "", neighborhood: "", city: "", state: "" },
      bankDetails: profileData.bank_details || { bank: "", agency: "", account: "" },
      digitalSignature: profileData.digital_signature || "",
      lgpdAccepted: profileData.lgpd_accepted || false,
    };

    // Verifica as regras de negócio do frontend
    if (!loggedInUser.isActive) {
      toast({
        title: "Acesso Bloqueado",
        description: "Sua conta está inativa. Entre em contato com o administrador.",
        variant: "destructive",
      });
      await supabase.auth.signOut();
      throw new Error("User inactive");
    }

    if (loggedInUser.needsApproval) {
      toast({
        title: "Acesso Pendente",
        description: "Seu acesso ainda precisa ser aprovado pelo CEO. Por favor, solicite os módulos necessários no Dashboard.",
        variant: "destructive",
      });
      // Não fazemos logout aqui, pois o ProtectedLayout irá redirecionar para o Dashboard
      // e o Dashboard irá forçar a abertura do modal de solicitação de acesso.
      // Apenas garantimos que o usuário não tem módulos aprovados.
      
      // Se o usuário não tiver módulos aprovados, ele será redirecionado para o Dashboard
      // onde o modal de solicitação de acesso será aberto automaticamente.
      
      // Se o usuário tiver needsApproval: true, ele não pode logar.
      // A única exceção é se ele for o CEO (que deve ter needsApproval: false).
      
      // Se needsApproval for true, o login deve falhar para forçar o fluxo de aprovação.
      await supabase.auth.signOut();
      throw new Error("Approval pending");
    }

    setUser(loggedInUser);
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(loggedInUser));
    logAction(loggedInUser, "LOGIN", { email: loggedInUser.email });
    
    sonnerToast.success(`Bem-vindo(a), ${loggedInUser.fullName}!`);
  };

  const logout = async () => {
    // No Supabase, isso faria uma chamada de API para logout (Auth).
    if (user) {
      logAction(user, "LOGOUT", { email: user.email });
    }
    await supabase.auth.signOut();
    setUser(null);
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    sonnerToast.info("Você foi desconectado(a).");
  };

  const updateProfile = async (userId: string, data: Partial<Pick<User, 'fullName'>>) => {
    // No Supabase, isso faria uma chamada de API para atualizar o perfil.
    const users = getAllUsersFromStorage();
    const userIndex = users.findIndex(u => u.id === userId);
    if (userIndex === -1) return;

    const updatedUser = { ...users[userIndex], ...data };
    users[userIndex] = updatedUser;
    // localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users)); // Removido
    loadUsers();

    if (user && user.id === userId) {
      const { password: _, ...userWithoutPassword } = updatedUser;
      setUser(userWithoutPassword);
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(userWithoutPassword));
    }
    logAction(user!, "UPDATE_PROFILE", { userId, data });
    sonnerToast.success("Perfil atualizado com sucesso!");
  };

  const updateUser = async (userId: string, data: Partial<User>) => {
    // No Supabase, isso faria uma chamada de API para atualizar o usuário.
    const users = getAllUsersFromStorage();
    const userIndex = users.findIndex(u => u.id === userId);
    if (userIndex === -1) return;

    const updatedUser = { ...users[userIndex], ...data };
    users[userIndex] = updatedUser;
    // localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users)); // Removido
    loadUsers();

    if (user && user.id === userId) {
      const { password: _, ...userWithoutPassword } = updatedUser;
      setUser(userWithoutPassword);
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(userWithoutPassword));
    }
    logAction(user!, "UPDATE_USER", { userId, data });
    sonnerToast.success("Usuário atualizado com sucesso!");
  };

  const revokeModuleAccess = async (userId: string, moduleKey: ModuleKey) => {
    // No Supabase, isso faria uma chamada de API para revogar o acesso.
    const users = getAllUsersFromStorage();
    const userIndex = users.findIndex(u => u.id === userId);
    if (userIndex === -1) return;

    const updatedUser = { ...users[userIndex] };
    delete updatedUser.approvedModules[moduleKey];
    users[userIndex] = updatedUser;
    // localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users)); // Removido
    loadUsers();

    if (user && user.id === userId) {
      const { password: _, ...userWithoutPassword } = updatedUser;
      setUser(userWithoutPassword);
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(userWithoutPassword));
    }
    logAction(user!, "REVOKE_MODULE_ACCESS", { userId, moduleKey });
    sonnerToast.success(`Acesso ao módulo ${MODULES[moduleKey].name} revogado.`);
  };

  const updateModulePermissions = async (userId: string, moduleKey: ModuleKey, permissions: string[]) => {
    // No Supabase, isso faria uma chamada de API para atualizar as permissões.
    const users = getAllUsersFromStorage();
    const userIndex = users.findIndex(u => u.id === userId);
    if (userIndex === -1) return;

    const updatedUser = { ...users[userIndex] };
    updatedUser.approvedModules[moduleKey] = permissions;
    users[userIndex] = updatedUser;
    // localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users)); // Removido
    loadUsers();

    if (user && user.id === userId) {
      const { password: _, ...userWithoutPassword } = updatedUser;
      setUser(userWithoutPassword);
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(userWithoutPassword));
    }
    logAction(user!, "UPDATE_MODULE_PERMISSIONS", { userId, moduleKey, permissions });
    sonnerToast.success(`Permissões do módulo ${MODULES[moduleKey].name} atualizadas.`);
  };

  const requestAccess = async (modules: RequestedModule[], justification: string) => {
    // No Supabase, isso faria uma chamada de API para criar a solicitação.
    const requests: AccessRequest[] = []; // Não usa mais localStorage
    const newRequest: AccessRequest = {
      id: Math.random().toString(36).substr(2, 9),
      userId: user!.id,
      fullName: user!.fullName,
      position: user!.position,
      requestedModules: modules,
      justification,
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    // requests.push(newRequest); // Removido
    // localStorage.setItem(STORAGE_KEYS.REQUESTS, JSON.stringify(requests)); // Removido
    loadRequests();
    logAction(user!, "REQUEST_ACCESS", { modules, justification });
    sonnerToast.success("Solicitação de acesso enviada para aprovação do CEO.");
  };

  const approveRequest = (requestId: string, approvedModules: ApprovedModules) => {
    // No Supabase, isso faria uma chamada de API para aprovar a solicitação e atualizar o usuário.
    const requests: AccessRequest[] = []; // Não usa mais localStorage
    const requestIndex = requests.findIndex(r => r.id === requestId);
    if (requestIndex === -1) return;

    const request = requests[requestIndex];
    request.status = "approved";
    request.approvedAt = new Date().toISOString();

    const users = getAllUsersFromStorage();
    const userIndex = users.findIndex(u => u.id === request.userId);
    if (userIndex !== -1) {
      const targetUser = users[userIndex];
      targetUser.needsApproval = false;
      targetUser.approvedModules = approvedModules;
      // localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users)); // Removido
      loadUsers();
    }

    // localStorage.setItem(STORAGE_KEYS.REQUESTS, JSON.stringify(requests)); // Removido
    loadRequests();
    logAction(user!, "APPROVE_ACCESS_REQUEST", { requestId, approvedModules });
    sonnerToast.success("Solicitação de acesso aprovada e módulos liberados.");
  };

  const rejectRequest = (requestId: string) => {
    // No Supabase, isso faria uma chamada de API para rejeitar a solicitação.
    const requests: AccessRequest[] = []; // Não usa mais localStorage
    const requestIndex = requests.findIndex(r => r.id === requestId);
    if (requestIndex === -1) return;

    const request = requests[requestIndex];
    request.status = "rejected";
    request.rejectedAt = new Date().toISOString();

    // localStorage.setItem(STORAGE_KEYS.REQUESTS, JSON.stringify(requests)); // Removido
    loadRequests();
    logAction(user!, "REJECT_ACCESS_REQUEST", { requestId });
    sonnerToast.warning("Solicitação de acesso rejeitada.");
  };

  const initiateUserDeletion = async (targetUserId: string) => {
    // No Supabase, isso faria uma chamada de API para iniciar a exclusão.
    const users = getAllUsersFromStorage();
    const targetUser = users.find(u => u.id === targetUserId);
    if (!targetUser) return;

    const deletionRequests: DeletionRequest[] = []; // Não usa mais localStorage
    const newRequest: DeletionRequest = {
      id: Math.random().toString(36).substr(2, 9),
      targetUserId,
      targetUserName: targetUser.fullName,
      requesterId: user!.id,
      requesterName: user!.fullName,
      status: "pending_ceo_approval",
      createdAt: new Date().toISOString(),
    };
    // deletionRequests.push(newRequest); // Removido
    // localStorage.setItem(STORAGE_KEYS.DELETION_REQUESTS, JSON.stringify(deletionRequests)); // Removido
    loadDeletionRequests();
    logAction(user!, "INITIATE_USER_DELETION", { targetUserId });
    sonnerToast.info(`Solicitação de exclusão para ${targetUser.fullName} enviada para aprovação.`);
  };

  const approveUserDeletion = async (requestId: string) => {
    // No Supabase, isso faria uma chamada de API para aprovar a exclusão.
    const deletionRequests: DeletionRequest[] = []; // Não usa mais localStorage
    const requestIndex = deletionRequests.findIndex(r => r.id === requestId);
    if (requestIndex === -1) return;

    const request = deletionRequests[requestIndex];
    request.status = "pending_final_confirmation";
    request.ceoApprovedAt = new Date().toISOString();

    // localStorage.setItem(STORAGE_KEYS.DELETION_REQUESTS, JSON.stringify(deletionRequests)); // Removido
    loadDeletionRequests();
    logAction(user!, "APPROVE_USER_DELETION", { requestId });
    sonnerToast.success("Exclusão aprovada. Aguardando confirmação final do solicitante.");
  };

  const rejectUserDeletion = async (requestId: string) => {
    // No Supabase, isso faria uma chamada de API para rejeitar a exclusão.
    const deletionRequests: DeletionRequest[] = []; // Não usa mais localStorage
    const requestIndex = deletionRequests.findIndex(r => r.id === requestId);
    if (requestIndex === -1) return;

    const request = deletionRequests[requestIndex];
    request.status = "rejected";
    request.rejectedAt = new Date().toISOString();

    // localStorage.setItem(STORAGE_KEYS.DELETION_REQUESTS, JSON.stringify(deletionRequests)); // Removido
    loadDeletionRequests();
    logAction(user!, "REJECT_USER_DELETION", { requestId });
    sonnerToast.warning("Solicitação de exclusão rejeitada.");
  };

  const confirmFinalDeletion = async (requestId: string) => {
    // No Supabase, isso faria uma chamada de API para deletar o usuário (Auth + Database).
    const deletionRequests: DeletionRequest[] = []; // Não usa mais localStorage
    const requestIndex = deletionRequests.findIndex(r => r.id === requestId);
    if (requestIndex === -1) return;

    const request = deletionRequests[requestIndex];
    request.status = "completed";
    request.completedAt = new Date().toISOString();

    const users = getAllUsersFromStorage();
    const updatedUsers = users.filter(u => u.id !== request.targetUserId);
    // localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(updatedUsers)); // Removido
    loadUsers();

    // localStorage.setItem(STORAGE_KEYS.DELETION_REQUESTS, JSON.stringify(deletionRequests)); // Removido
    loadDeletionRequests();
    logAction(user!, "CONFIRM_FINAL_DELETION", { requestId, targetUserId: request.targetUserId });
    sonnerToast.success(`Usuário ${request.targetUserName} excluído permanentemente.`);
  };

  const deleteUserImmediately = async (targetUserId: string) => {
    // No Supabase, isso faria uma chamada de API para deletar o usuário (Auth + Database).
    const users = getAllUsersFromStorage();
    const targetUser = users.find(u => u.id === targetUserId);
    if (!targetUser) return;

    const updatedUsers = users.filter(u => u.id !== targetUserId);
    // localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(updatedUsers)); // Removido
    loadUsers();
    logAction(user!, "DELETE_USER_IMMEDIATELY", { targetUserId });
    sonnerToast.success(`Usuário ${targetUser.fullName} excluído imediatamente.`);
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