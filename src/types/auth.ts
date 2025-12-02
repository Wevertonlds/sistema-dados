import { Store } from "@/lib/stores";
import { PermissionLevel, Permission } from "@/lib/permissions";
import { ModuleKey, Module } from "@/lib/hierarchy";
import { HistoryEntry } from "./hr";

export type { ModuleKey };
export type PermissionLevel = "VIEW" | "INSERT" | "EDIT" | "DELETE" | "UPLOAD" | "DOWNLOAD" | "FULL";

export type Position = 
  | "CEO"
  | "DIRETOR"
  | "GERENTE"
  | "SUB_GERENTE"
  | "INSPETOR"
  | "VENDEDOR"
  | "ENTREGADOR"
  | "ANALISTA";

export type ApprovedModules = Partial<Record<ModuleKey, PermissionLevel[]>>;

export interface RequestedModule {
  moduleKey: ModuleKey;
  permissionLevels: PermissionLevel[];
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  position: Position;
  hierarchyLevel: number;
  isActive: boolean;
  needsApproval: boolean;
  approvedModules: ApprovedModules;
  createdAt: string;
  storeIds: string[];
  canApproveUpToLevel?: number;
  canDeleteUsers?: boolean;
  canViewSystemLogs?: boolean;
  canUseChat?: boolean;
  canManageModules?: boolean;

  // Campos de RH expandidos
  phone?: string;
  address?: {
    cep: string;
    street: string;
    number: string;
    complement: string;
    neighborhood: string;
    city: string;
    state: string;
  };
  hireDate?: string;
  department?: string;
  emergencyContact?: { name: string; phone: string };
  personalFolderId?: string;
  employmentHistory?: HistoryEntry[];
  salary?: number;
  workload?: string; // NOVO CAMPO: Carga Horária (ex: '40h semanais', '6h diárias')
  healthInfo?: {
    hasChronicDisease: boolean;
    diseaseDescription: string;
    isPcd: boolean;
    pcdDescription: string;
  };
}

export interface AccessRequest {
  id: string;
  userId: string;
  requestedModules: RequestedModule[];
  justification: string;
  status: "pending" | "approved" | "rejected";
  approvedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DeletionRequest {
  id: string;
  targetUserId: string;
  requesterId: string;
  status: "pending_ceo_approval" | "pending_final_confirmation" | "completed" | "rejected";
  createdAt: string;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  action: string;
  details: Record<string, any>;
}