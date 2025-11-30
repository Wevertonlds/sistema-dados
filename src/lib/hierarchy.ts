import { PermissionLevel } from "./permissions";
import { Position } from "@/types/auth";

export type ModuleKey = "dashboard" | "inventory" | "billing" | "hr" | "crm" | "reports";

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
    permissions: [{ key: "view_reports", defaultLevel: "READ" }],
  },
  inventory: {
    key: "inventory",
    name: "Inventário",
    description: "Gerenciamento de estoque e produtos.",
    permissions: [{ key: "manage_inventory", defaultLevel: "WRITE" }],
  },
  billing: {
    key: "billing",
    name: "Faturamento",
    description: "Emissão e controle de notas fiscais.",
    permissions: [{ key: "process_sales", defaultLevel: "WRITE" }],
  },
  hr: {
    key: "hr",
    name: "Recursos Humanos",
    description: "Gestão de pessoal e folha de pagamento.",
    permissions: [{ key: "manage_users", defaultLevel: "READ" }],
  },
  crm: {
    key: "crm",
    name: "CRM",
    description: "Gestão de relacionamento com clientes.",
    permissions: [{ key: "process_sales", defaultLevel: "READ" }],
  },
  reports: {
    key: "reports",
    name: "Relatórios de Vendas",
    description: "Visualização detalhada de performance de vendas.",
    permissions: [{ key: "view_reports", defaultLevel: "READ" }],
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
      { module: "inventory", level: "FULL" },
      { module: "billing", level: "FULL" },
      { module: "hr", level: "FULL" },
      { module: "crm", level: "FULL" },
      { module: "reports", level: "FULL" },
    ],
  },
  {
    level: 2,
    position: "DIRETOR",
    canApproveUpToLevel: 7,
    defaultPermissions: [
      { module: "dashboard", level: "FULL" },
      { module: "inventory", level: "WRITE" },
      { module: "billing", level: "WRITE" },
      { module: "reports", level: "READ" },
    ],
  },
  {
    level: 3,
    position: "GERENTE",
    canApproveUpToLevel: 6,
    defaultPermissions: [
      { module: "dashboard", level: "READ" },
      { module: "inventory", level: "WRITE" },
      { module: "billing", level: "WRITE" },
    ],
  },
  {
    level: 4,
    position: "SUB_GERENTE",
    canApproveUpToLevel: 5,
    defaultPermissions: [
      { module: "dashboard", level: "READ" },
      { module: "inventory", level: "READ" },
      { module: "billing", level: "WRITE" },
    ],
  },
  {
    level: 5,
    position: "INSPETOR",
    canApproveUpToLevel: 4,
    defaultPermissions: [
      { module: "dashboard", level: "READ" },
      { module: "inventory", level: "READ" },
    ],
  },
  {
    level: 6,
    position: "VENDEDOR",
    canApproveUpToLevel: 3,
    defaultPermissions: [
      { module: "dashboard", level: "READ" },
      { module: "billing", level: "WRITE" },
    ],
  },
  {
    level: 7,
    position: "ENTREGADOR",
    canApproveUpToLevel: 2,
    defaultPermissions: [
      { module: "dashboard", level: "READ" },
    ],
  },
  {
    level: 8,
    position: "ANALISTA",
    canApproveUpToLevel: 2,
    defaultPermissions: [
      { module: "dashboard", level: "READ" },
      { module: "reports", level: "READ" },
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