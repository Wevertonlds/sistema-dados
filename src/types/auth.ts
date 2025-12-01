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

  // Novos campos de RH
  phone?: string;
  address?: string; // Simplificado por enquanto
  hireDate?: string;
  department?: string;
  emergencyContact?: { name: string; phone: string };
  personalFolderId?: string; // ID da pasta de documentos no sistema de documentação
  employmentHistory?: HistoryEntry[];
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