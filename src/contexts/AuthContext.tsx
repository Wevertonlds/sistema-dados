import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { User, AccessRequest, DeletionRequest, Position, RequestedModule, ApprovedModules, ModuleKey } from "@/types/auth";
import { toast } from "@/hooks/use-toast";
import { toast as sonnerToast } from "sonner";
import { logAction } from "@/lib/logger";
import { supabase } from "@/lib/supabase";
import { Store, initializeStore } from "@/lib/stores";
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

// Funções de mock de storage agora retornam arrays vazios ou no-op
function getAllUsersFromStorage(): StoredUser[] { return []; }
function getAllStoresFromStorage(): Store[] { return []; }
function getPositionsFromStorage(): Position[] { return []; }
function savePositionsToStorage(positions: Position[]) { /* No-op */ }

// Função auxiliar para mapear dados do Supabase para o tipo AccessRequest
const mapToAccessRequest = (data: any): AccessRequest => ({
    id: data.id,
    userId: data.user_id,
    requestedModules: data.requested_modules,
    justification: data.justification,
    status: data.status,
    approvedBy: data.approved_by,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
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
      cnpj: storeData.cnpj, // Adicionado CNPJ
      phone: storeData.phone, // Adicionado phone
      email: storeData.email, // Adicionado email
      address: storeData.address,
      employeeCount: storeData.employee_count, // Adicionado employeeCount
      operatingHours: storeData.operating_hours,
      createdAt: storeData.created_at,
      // is_active não existe na tabela stores, removido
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
      canApproveUpToLevel: profileData.can_approve_up_to_level, // Adicionado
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
      address: profileData.address || undefined, // Usando undefined se vazio
      bankDetails: profileData.bank_details || undefined, // Usando undefined se vazio
      digitalSignature: profileData.digital_signature || "",
      lgpdAccepted: profileData.lgpd_accepted || false,
    }));

    setAllUsers(users);
  }, []);
  
  const loadRequests = useCallback(async () => {
    const { data, error } = await supabase
        .from('access_requests')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) {
        console.error("Erro ao carregar solicitações de acesso:", error);
        return;
    }

    const allRequestsData = data.map(mapToAccessRequest);
    setAllRequests(allRequestsData);
    
    if (!user) {
        setPendingRequests([]);
        return;
    }
    
    // Filtra as solicitações pendentes que o usuário logado pode aprovar
    const userHierarchy = getHierarchyByPosition(user.position);
    const approvalLevel = user.canApproveUpToLevel ?? userHierarchy.canApproveUpToLevel;

    const pending = allRequestsData.filter(request => {
        if (request.status !== 'pending') return false;
        
        // Tenta encontrar o solicitante. Se não encontrar, o solicitante é 'Usuário não encontrado'.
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
        // Ex: Gerente (Nível 3) só vê Nível 4, 5, 6...
        if (requesterHierarchy.level > user.hierarchyLevel) {
            // E verifica se o nível de aprovação do aprovador cobre o nível do solicitante.
            return requesterHierarchy.level <= approvalLevel;
        }
        
        return false;
    });

    setPendingRequests(pending);
  }, [user, allUsers]); // Depende de user e allUsers para aplicar a regra de hierarquia
  
  const loadDeletionRequests = useCallback(async () => {
    // A tabela 'deletion_requests' não existe no schema fornecido.
    // Vamos simular o carregamento, mas manter a estrutura para futura implementação no Supabase.
    
    // Se a tabela existisse, a query seria:
    /*
    const { data, error } = await supabase
        .from('deletion_requests')
        .select('*')
        .order('created_at', { ascending: false });
    
    if (error) {
        console.error("Erro ao carregar solicitações de exclusão:", error);
        return;
    }
    const all = data.map(mapToDeleteRequest);
    */
    
    const all: DeletionRequest[] = []; // Mocking empty array
    setAllDeletionRequests(all);

    if (!user) {
        setDeletionRequests([]);
        setRequestsToConfirm([]);
        return;
    }
    
    // Mocking filtering logic based on user role
    const pendingCEO = all.filter(req => req.status === 'pending_ceo_approval');
    const pendingConfirm = all.filter(req => req.status === 'pending_final_confirmation' && req.requesterId === user.id);

    setDeletionRequests(pendingCEO);
    setRequestsToConfirm(pendingConfirm);
  }, [user]);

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
            canApproveUpToLevel: profileData.can_approve_up_to_level, // Adicionado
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
            address: profileData.address || undefined,
            bankDetails: profileData.bank_details || undefined,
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
        loadUsers();
        loadDeletionRequests();
      }
    });

    loadStores();
    loadPositions();
    loadUsers();
    loadDeletionRequests();

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [loadDeletionRequests, loadStores, loadPositions]);
  
  // Efeito para carregar requisições sempre que o usuário logado ou a lista de usuários mudar
  useEffect(() => {
      if (user && allUsers.length > 0) {
          loadRequests();
      }
  }, [user, allUsers, loadRequests]);

  const addStore = async (storeData: Omit<Store, "id" | "operatingHours"> & { operatingHours?: Store['operatingHours'] }) => {
    if (!user || user.position !== 'CEO') return;

    const storeToInsert = {
      name: storeData.name,
      cnpj: storeData.cnpj,
      phone: storeData.phone,
      email: storeData.email,
      address: storeData.address,
      employee_count: storeData.employeeCount,
      operating_hours: storeData.operatingHours || initializeStore(storeData).operatingHours,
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

    const storeToUpdate: any = {
      name: storeData.name,
      cnpj: storeData.cnpj,
      phone: storeData.phone,
      email: storeData.email,
      address: storeData.address,
      employee_count: storeData.employeeCount,
      operating_hours: storeData.operatingHours,
    };
    
    // Remove campos undefined para evitar erros de atualização
    Object.keys(storeToUpdate).forEach(key => storeToUpdate[key] === undefined && delete storeToUpdate[key]);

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
    // 1. Cria o usuário no Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: email,
      password: password,
      options: {
        data: {
          fullName: fullName, // Usando 'fullName' para o trigger
          position: position, // Usando 'position' para o trigger
          hierarchyLevel: getHierarchyByPosition(position).level, // Passando nível para o trigger
          storeIds: storeIds, // Passando storeIds para o trigger
          // Outros campos necessários para o handle_new_user
        },
      }
    });

    if (authError) {
      sonnerToast.error("Erro no cadastro", { description: authError.message });
      throw new Error(authError.message);
    }

    if (!authData.user) {
      sonnerToast.error("Erro no cadastro", { description: "Usuário não retornado após o cadastro." });
      throw new Error("User not returned after sign up");
    }

    // O perfil é criado automaticamente pelo trigger handle_new_user.
    // Não precisamos mais da inserção manual aqui.

    logAction(authData.user as unknown as User, "REGISTER", { email, position, storeIds });
    loadUsers();
    
    sonnerToast.success("Cadastro realizado!", {
      description: "Faça login para solicitar acesso aos módulos.",
    });
  };

  const createEmployee = async (data: Omit<User, 'id' | 'createdAt' | 'isActive' | 'needsApproval' | 'approvedModules' | 'hierarchyLevel'> & { password: string }) => {
    if (!user) throw new Error("Apenas usuários autenticados podem criar colaboradores.");

    const hierarchy = getHierarchyByPosition(data.position as Position);

    // 1. Cria o usuário no Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        data: {
          fullName: data.fullName,
          position: data.position,
          hierarchyLevel: hierarchy.level,
          storeIds: data.storeIds,
          // Campos adicionais para o trigger handle_new_user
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
          needsApproval: true,
          canUseChat: true,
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

    // O perfil é criado automaticamente pelo trigger handle_new_user.
    // A inserção manual do perfil foi removida.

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
      canApproveUpToLevel: profileData.can_approve_up_to_level,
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
      address: profileData.address || undefined,
      bankDetails: profileData.bank_details || undefined,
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

    // Permite o login, mas avisa sobre a aprovação pendente
    if (loggedInUser.needsApproval) {
        toast({
            title: "Acesso Limitado",
            description: "Seu perfil está ativo, mas você precisa solicitar acesso aos módulos no Dashboard.",
            variant: "warning",
        });
    }

    setUser(loggedInUser);
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(loggedInUser));
    logAction(loggedInUser, "LOGIN", { email: loggedInUser.email });
    
    sonnerToast.success(`Bem-vindo(a), ${loggedInUser.fullName}!`);
  };

  const logout = async () => {
    if (user) {
      logAction(user, "LOGOUT", { email: user.email });
    }
    await supabase.auth.signOut();
    setUser(null);
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    sonnerToast.info("Você foi desconectado(a).");
  };

  const updateProfile = async (userId: string, data: Partial<Pick<User, 'fullName'>>) => {
    if (!user) return;

    const { error } = await supabase
        .from('profiles')
        .update({ full_name: data.fullName })
        .eq('id', userId);

    if (error) {
        sonnerToast.error("Erro ao atualizar perfil", { description: error.message });
        throw new Error(error.message);
    }

    logAction(user, "UPDATE_PROFILE", { userId, data });
    loadUsers();
    
    // Atualiza o usuário logado se for o próprio
    if (user.id === userId) {
        setUser(prev => prev ? { ...prev, fullName: data.fullName || prev.fullName } : null);
    }
    
    sonnerToast.success("Perfil atualizado com sucesso!");
  };

  const updateUser = async (userId: string, data: Partial<User>) => {
    if (!user) return;

    const updateData: any = {
        position: data.position,
        is_active: data.isActive,
        can_approve_up_to_level: data.canApproveUpToLevel,
        can_delete_users: data.canDeleteUsers,
        can_use_chat: data.canUseChat,
        can_manage_modules: data.canManageModules,
        can_manage_users: data.canManageUsers,
        store_ids: data.storeIds,
        // approved_modules é atualizado separadamente em updateModulePermissions
    };
    
    // Remove campos undefined para evitar erros de atualização
    Object.keys(updateData).forEach(key => updateData[key] === undefined && delete updateData[key]);

    const { error } = await supabase
        .from('profiles')
        .update(updateData)
        .eq('id', userId);

    if (error) {
        sonnerToast.error("Erro ao atualizar usuário", { description: error.message });
        throw new Error(error.message);
    }

    logAction(user, "UPDATE_USER", { userId, data });
    loadUsers();
    
    // Atualiza o usuário logado se for o próprio
    if (user.id === userId) {
        setUser(prev => prev ? { ...prev, ...data } : null);
    }
    
    sonnerToast.success("Usuário atualizado com sucesso!");
  };

  const revokeModuleAccess = async (userId: string, moduleKey: ModuleKey) => {
    if (!user) return;

    const targetUser = allUsers.find(u => u.id === userId);
    if (!targetUser) return;

    const newApprovedModules = { ...targetUser.approvedModules };
    delete newApprovedModules[moduleKey];

    const { error } = await supabase
        .from('profiles')
        .update({ approved_modules: newApprovedModules })
        .eq('id', userId);

    if (error) {
        sonnerToast.error("Erro ao revogar acesso", { description: error.message });
        throw new Error(error.message);
    }

    logAction(user, "REVOKE_MODULE_ACCESS", { userId, moduleKey });
    loadUsers();
    sonnerToast.success(`Acesso ao módulo ${MODULES[moduleKey].name} revogado.`);
  };

  const updateModulePermissions = async (userId: string, moduleKey: ModuleKey, permissions: string[]) => {
    if (!user) return;

    const targetUser = allUsers.find(u => u.id === userId);
    if (!targetUser) return;

    const newApprovedModules = { 
        ...targetUser.approvedModules, 
        [moduleKey]: permissions 
    };

    const { error } = await supabase
        .from('profiles')
        .update({ approved_modules: newApprovedModules })
        .eq('id', userId);

    if (error) {
        sonnerToast.error("Erro ao atualizar permissões", { description: error.message });
        throw new Error(error.message);
    }

    logAction(user, "UPDATE_MODULE_PERMISSIONS", { userId, moduleKey, permissions });
    loadUsers();
    sonnerToast.success(`Permissões do módulo ${MODULES[moduleKey].name} atualizadas.`);
  };

  const requestAccess = async (modules: RequestedModule[], justification: string) => {
    if (!user) return;

    const newRequest = {
      user_id: user.id,
      requested_modules: modules,
      justification,
      status: "pending",
    };

    const { error } = await supabase
        .from('access_requests')
        .insert([newRequest]);

    if (error) {
        sonnerToast.error("Erro ao enviar solicitação", { description: error.message });
        throw new Error(error.message);
    }

    logAction(user, "REQUEST_ACCESS", { modules, justification });
    loadRequests(); // Recarrega as requisições para atualizar o painel do CEO
    sonnerToast.success("Solicitação de acesso enviada para aprovação.");
  };

  const approveRequest = async (requestId: string, approvedModules: ApprovedModules) => {
    if (!user) return;

    // 1. Atualiza o status da requisição
    const { data: requestData, error: requestError } = await supabase
        .from('access_requests')
        .update({ 
            status: "approved", 
            approved_by: user.id,
            updated_at: new Date().toISOString(),
        })
        .eq('id', requestId)
        .select('user_id')
        .single();

    if (requestError || !requestData) {
        sonnerToast.error("Erro ao aprovar solicitação", { description: requestError?.message });
        return;
    }
    
    const targetUserId = requestData.user_id;
    const targetUser = allUsers.find(u => u.id === targetUserId);
    if (!targetUser) return;

    // 2. Atualiza o perfil do usuário com os novos módulos e remove a flag needs_approval
    const finalApprovedModules = { ...targetUser.approvedModules, ...approvedModules };
    
    const { error: profileError } = await supabase
        .from('profiles')
        .update({ 
            needs_approval: false,
            approved_modules: finalApprovedModules,
        })
        .eq('id', targetUserId);

    if (profileError) {
        sonnerToast.error("Erro ao atualizar permissões do usuário", { description: profileError.message });
        return;
    }

    logAction(user, "APPROVE_ACCESS_REQUEST", { requestId, approvedModules });
    loadRequests();
    loadUsers(); // Recarrega usuários para atualizar o perfil do solicitante
    sonnerToast.success("Solicitação de acesso aprovada e módulos liberados.");
  };

  const rejectRequest = async (requestId: string) => {
    if (!user) return;

    const { error } = await supabase
        .from('access_requests')
        .update({ 
            status: "rejected", 
            approved_by: user.id,
            updated_at: new Date().toISOString(),
        })
        .eq('id', requestId);

    if (error) {
        sonnerToast.error("Erro ao rejeitar solicitação", { description: error.message });
        return;
    }

    logAction(user, "REJECT_ACCESS_REQUEST", { requestId });
    loadRequests();
    sonnerToast.warning("Solicitação de acesso rejeitada.");
  };

  const initiateUserDeletion = async (targetUserId: string) => {
    // Mock: A tabela 'deletion_requests' não existe no schema fornecido.
    sonnerToast.info("Funcionalidade de exclusão em duas etapas desativada (tabela 'deletion_requests' ausente).");
  };

  const approveUserDeletion = async (requestId: string) => {
    // Mock
    sonnerToast.info("Funcionalidade de exclusão em duas etapas desativada (tabela 'deletion_requests' ausente).");
  };

  const rejectUserDeletion = async (requestId: string) => {
    // Mock
    sonnerToast.info("Funcionalidade de exclusão em duas etapas desativada (tabela 'deletion_requests' ausente).");
  };

  const confirmFinalDeletion = async (requestId: string) => {
    // Mock
    sonnerToast.info("Funcionalidade de exclusão em duas etapas desativada (tabela 'deletion_requests' ausente).");
  };

  const deleteUserImmediately = async (targetUserId: string) => {
    if (!user || user.position !== 'CEO') return;

    // 1. Deleta o perfil (o CASCADE deve cuidar do auth.users se configurado, mas vamos deletar o auth.user explicitamente)
    const { error: profileError } = await supabase
        .from('profiles')
        .delete()
        .eq('id', targetUserId);
        
    if (profileError) {
        sonnerToast.error("Erro ao deletar perfil", { description: profileError.message });
        return;
    }
    
    // 2. Deleta o usuário do Auth
    const { error: authError } = await supabase.auth.admin.deleteUser(targetUserId);
    
    if (authError) {
        sonnerToast.error("Erro ao deletar usuário do Auth", { description: authError.message });
        return;
    }

    logAction(user, "DELETE_USER_IMMEDIATELY", { targetUserId });
    loadUsers();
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