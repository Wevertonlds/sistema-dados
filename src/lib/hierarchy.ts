import { PermissionLevel } from "./permissions";
import { Position } from "@/types/auth";

export type ModuleKey = "dashboard" | "hr" | "documentation" | "audit_log";

export interface Module {
  key: ModuleKey;
  name: string;
  description: string;
  permissions: {
    key: string; // Corresponds to Permission.key
    defaultLevel: PermissionLevel;
  }[];
}

export const MODULES: Record<ModuleKey, Module> = {
  dashboard: {
    key: "dashboard",
    name: "Dashboard Principal",
    description: "Acesso à visão geral do sistema.",
    permissions: [{ key: "view_reports", defaultLevel: "VIEW" }],
  },
  hr: {
    key: "hr",
    name: "Recursos Humanos",
    description: "Gestão de pessoal e controle de acesso.",
    permissions: [{ key: "manage_users", defaultLevel: "VIEW" }],
  },
  documentation: {
    key: "documentation",
    name: "Documentação",
    description: "Gerenciamento de arquivos e pastas com controle de permissões.",
    permissions: [{ key: "manage_documents", defaultLevel: "VIEW" }],
  },
  audit_log: {
    key: "audit_log",
    name: "Logs de Auditoria",
    description: "Visualização do histórico de ações do sistema.",
    permissions: [{ key: "view_audit_log", defaultLevel: "VIEW" }],
  },
};

export interface HierarchyLevel {
  level: number;
  position: Position;
  canApproveUpToLevel: number;
  defaultPermissions: {
    module: ModuleKey;
    level: PermissionLevel;
  }[];
}

export const HIERARCHY_LEVELS: HierarchyLevel[] = [
  {
    level: 1,
    position: "CEO",
    canApproveUpToLevel: 8,
    defaultPermissions: [
      { module: "dashboard", level: "FULL" },
      { module: "hr", level: "FULL" },
      { module: "documentation", level: "FULL" },
      { module: "audit_log", level: "VIEW" }, // Adicionado Log de Auditoria
    ],
  },
  {
    level: 2,
    position: "DIRETOR",
    canApproveUpToLevel: 7,
    defaultPermissions: [
      { module: "dashboard", level: "FULL" },
      { module: "hr", level: "EDIT" },
    ],
  },
  {
    level: 3,
    position: "GERENTE",
    canApproveUpToLevel: 6,
    defaultPermissions: [
      { module: "dashboard", level: "VIEW" },
      { module: "hr", level: "VIEW" },
    ],
  },
  {
    level: 4,
    position: "SUB_GERENTE",
    canApproveUpToLevel: 5,
    defaultPermissions: [
      { module: "dashboard", level: "VIEW" },
    ],
  },
  {
    level: 5,
    position: "INSPETOR",
    canApproveUpToLevel: 4,
    defaultPermissions: [
      { module: "dashboard", level: "VIEW" },
    ],
  },
  {
    level: 6,
    position: "VENDEDOR",
    canApproveUpToLevel: 3,
    defaultPermissions: [
      { module: "dashboard", level: "VIEW" },
    ],
  },
  {
    level: 7,
    position: "ENTREGADOR",
    canApproveUpToLevel: 2,
    defaultPermissions: [
      { module: "dashboard", level: "VIEW" },
    ],
  },
  {
    level: 8,
    position: "ANALISTA",
    canApproveUpToLevel: 2,
    defaultPermissions: [
      { module: "dashboard", level: "VIEW" },
    ],
  },
];

export const POSITIONS: Position[] = HIERARCHY_LEVELS.map(h => h.position);

export function getHierarchyByPosition(position: Position): HierarchyLevel {
  return HIERARCHY_LEVELS.find(h => h.position === position) || {
    level: 99,
    position: position,
    canApproveUpToLevel: 0,
    defaultPermissions: [],
  };
}