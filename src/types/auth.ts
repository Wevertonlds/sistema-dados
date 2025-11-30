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
  approvedModules: ModuleKey[];
  createdAt: string;
}

export interface AccessRequest {
  id: string;
  userId: string;
  requestedModules: ModuleKey[];
  justification: string;
  status: "pending" | "approved" | "rejected";
  approvedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  action: string;
  details: Record<string, any>;
}