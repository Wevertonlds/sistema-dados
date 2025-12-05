import { Store } from "@/lib/stores";
import { PermissionLevel, Permission } from "@/lib/permissions";
import { ModuleKey, Module } from "@/lib/hierarchy";

export type ModuleKey = "hr" | "documentation" | "audit_log";
export type PermissionLevel = "VIEW" | "INSERT" | "EDIT" | "DELETE" | "UPLOAD" | "DOWNLOAD" | "FULL";

export type Position = string;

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
  canUseChat?: boolean;
  canManageModules?: boolean;

  // Dados Pessoais (mantidos para o formulário de criação/edição)
  cpf?: string;
  rg?: string;
  birthDate?: string;
  nationality?: string;
  maritalStatus?: string;
  
  // Endereço
  address?: {
    cep: string;
    street: string;
    number: string;
    complement: string;
    neighborhood: string;
    city: string;
    state: string;
  };
  
  // Contato
  phone?: string;

  // Dados Profissionais
  profession?: string;
  department?: string;
  hireDate?: string;
  salary?: number;
  workload?: string;

  // Dados Bancários
  bankDetails?: {
    bank: string;
    agency: string;
    account: string;
  };

  // Documentos e Termos
  uploadedDocuments?: any[];
  digitalSignature?: string; // Armazena o nome digitado como assinatura
  lgpdAccepted?: boolean;
  
  // Campos antigos que podem ser reutilizados ou removidos
  emergencyContact?: { name: string; phone: string };
  personalFolderId?: string;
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