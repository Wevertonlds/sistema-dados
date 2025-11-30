import { Store } from "@/lib/stores";

// Redefinindo tipos básicos após a remoção da hierarquia complexa
export type Position = 
  | "CEO"
  | "DIRETOR"
  | "GERENTE"
  | "SUB_GERENTE"
  | "INSPETOR"
  | "VENDEDOR"
  | "ENTREGADOR"
  | "ANALISTA";

// Tipos de permissão e módulo removidos.

export interface User {
  id: string;
  email: string;
  fullName: string;
  position: Position;
  hierarchyLevel: number; // Mantido para referência, mas simplificado
  isActive: boolean;
  needsApproval: boolean; // Mantido para fluxo de registro
  approvedModules: {}; // Simplificado para objeto vazio
  createdAt: string;
  storeIds: string[];
  canApproveUpToLevel?: number;
  canDeleteUsers?: boolean;
  canViewSystemLogs?: boolean;
}

// AccessRequest e DeletionRequest são mantidos, mas simplificados
export interface AccessRequest {
  id: string;
  userId: string;
  requestedModules: string[]; // Simplificado para array de strings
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