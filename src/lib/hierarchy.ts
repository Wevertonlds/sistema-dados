import { PermissionLevel } from "./permissions";
import { Position } from "@/types/auth";

export type ModuleKey = "hr" | "documentation" | "goals";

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
  hr: {
    key: "hr",
    name: "Recursos Humanos", // Renomeado
    description: "Ferramenta para iniciar a criação de novos acessos e gerar códigos de convite.",
    permissions: [{ key: "manage_users", defaultLevel: "VIEW" }],
  },
  documentation: {
    key: "documentation",
    name: "Documentação",
    description: "Gerenciamento de arquivos e pastas com controle de permissões.",
    permissions: [{ key: "manage_documents", defaultLevel: "VIEW" }],
  },
  goals: {
    key: "goals",
    name: "Metas e Objetivos",
    description: "Acompanhamento e gestão de metas individuais e da equipe.",
    permissions: [{ key: "manage_goals", defaultLevel: "VIEW" }],
  },
};

export interface HierarchyLevel {
  level: number;
  position: Position;
  department: string; // NOVO CAMPO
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
    department: "Diretoria",
    canApproveUpToLevel: 10,
    defaultPermissions: [
      { module: "hr", level: "FULL" }, // CEO recebe FULL
      { module: "documentation", level: "FULL" }, // CEO recebe FULL
      { module: "goals", level: "FULL" }, // CEO recebe FULL
    ],
  },
  {
    level: 2,
    position: "DIRETOR",
    department: "Diretoria",
    canApproveUpToLevel: 9,
    defaultPermissions: [
      { module: "hr", level: "EDIT" },
      { module: "goals", level: "EDIT" },
    ],
  },
  {
    level: 3,
    position: "GERENTE_FARMACIA",
    department: "Operações de Loja",
    canApproveUpToLevel: 8,
    defaultPermissions: [
      { module: "goals", level: "EDIT" },
    ],
  },
  {
    level: 4,
    position: "FARMACEUTICO_RT",
    department: "Farmacêutico",
    canApproveUpToLevel: 7,
    defaultPermissions: [
      { module: "goals", level: "VIEW" },
    ],
  },
  {
    level: 5,
    position: "FARMACEUTICO",
    department: "Farmacêutico",
    canApproveUpToLevel: 6,
    defaultPermissions: [
      { module: "goals", level: "VIEW" },
    ],
  },
  {
    level: 6,
    position: "VENDEDOR",
    department: "Vendas",
    canApproveUpToLevel: 5,
    defaultPermissions: [
      { module: "goals", level: "VIEW" },
    ],
  },
  {
    level: 7,
    position: "OPERADOR_CAIXA",
    department: "Operações de Loja",
    canApproveUpToLevel: 4,
    defaultPermissions: [
      { module: "goals", level: "VIEW" },
    ],
  },
  {
    level: 8,
    position: "ENTREGADOR",
    department: "Logística",
    canApproveUpToLevel: 3,
    defaultPermissions: [],
  },
  {
    level: 9,
    position: "ANALISTA_RH",
    department: "Recursos Humanos",
    canApproveUpToLevel: 2,
    defaultPermissions: [],
  },
  {
    level: 10,
    position: "AUXILIAR_LIMPEZA",
    department: "Serviços Gerais",
    canApproveUpToLevel: 1,
    defaultPermissions: [],
  },
];

export const POSITIONS: Position[] = HIERARCHY_LEVELS.map(h => h.position);

export function getHierarchyByPosition(position: Position): HierarchyLevel {
  return HIERARCHY_LEVELS.find(h => h.position === position) || {
    level: 99,
    position: position,
    department: "Indefinido",
    canApproveUpToLevel: 0,
    defaultPermissions: [],
  };
}