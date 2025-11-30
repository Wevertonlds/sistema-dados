import { Store } from "@/lib/stores";

export type Position = 
  | "CEO"
  | "DIRETOR"
  | "GERENTE"
  | "SUB_GERENTE"
  | "INSPETOR"
  | "VENDEDOR"
  | "ENTREGADOR"
  | "ANALISTA";

export type ModuleKey =
  | "strategic"
  | "financial"
  | "reports"
  | "team_management"
  | "sales"
  | "metrics"
  | "operational"
  | "basic_reports"
  | "supervision"
  | "quality"
  | "clients"
  | "products"
  | "delivery"
  | "routes"
  | "analysis";

export type PermissionLevel = "read" | "insert" | "edit" | "delete" | "upload" | "download";

export interface RequestedModule {
  key: ModuleKey;
  permissions: PermissionLevel[];
}

export type ApprovedModules = Partial<Record<ModuleKey, PermissionLevel[]>>;

export interface Module {
  key: ModuleKey;
  name: string;
  description: string;
  icon: string;
}

export interface HierarchyLevel {
  level: number;
  position: Position;
  defaultModules: ModuleKey[];
  canApproveUpToLevel: number;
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
  storeIds: string[]; // Added store association
  canApproveUpToLevel?: number;
  canDeleteUsers?: boolean;
  canViewSystemLogs?: boolean;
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