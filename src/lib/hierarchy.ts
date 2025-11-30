import { HierarchyLevel, Module, ModuleKey, Position } from "@/types/auth";

export const HIERARCHY_LEVELS: Record<number, HierarchyLevel> = {
  1: {
    level: 1,
    position: "CEO",
    defaultModules: ["strategic", "financial", "reports", "team_management", "sales", "metrics", "operational", "basic_reports", "supervision", "quality", "clients", "products", "delivery", "routes", "analysis"],
    canApproveUpToLevel: 8,
  },
  2: {
    level: 2,
    position: "DIRETOR",
    defaultModules: ["strategic", "financial", "reports", "team_management", "sales", "metrics"],
    canApproveUpToLevel: 7,
  },
  3: {
    level: 3,
    position: "GERENTE",
    defaultModules: ["team_management", "sales", "metrics", "operational", "basic_reports"],
    canApproveUpToLevel: 6,
  },
  4: {
    level: 4,
    position: "SUB_GERENTE",
    defaultModules: ["operational", "sales", "basic_reports", "supervision"],
    canApproveUpToLevel: 5,
  },
  5: {
    level: 5,
    position: "INSPETOR",
    defaultModules: ["supervision", "quality", "operational"],
    canApproveUpToLevel: 4,
  },
  6: {
    level: 6,
    position: "VENDEDOR",
    defaultModules: ["sales", "clients", "products"],
    canApproveUpToLevel: 3,
  },
  7: {
    level: 7,
    position: "ENTREGADOR",
    defaultModules: ["delivery", "routes"],
    canApproveUpToLevel: 2,
  },
  8: {
    level: 8,
    position: "ANALISTA",
    defaultModules: ["analysis", "reports", "basic_reports"],
    canApproveUpToLevel: 2,
  },
};

export const MODULES: Record<ModuleKey, Module> = {
  strategic: {
    key: "strategic",
    name: "Planejamento Estratégico",
    description: "Planejamento de longo prazo e estratégias corporativas",
    icon: "Target",
  },
  financial: {
    key: "financial",
    name: "Financeiro",
    description: "Gestão financeira e orçamentária",
    icon: "DollarSign",
  },
  reports: {
    key: "reports",
    name: "Relatórios Avançados",
    description: "Relatórios detalhados e análises complexas",
    icon: "FileText",
  },
  team_management: {
    key: "team_management",
    name: "Gestão de Equipes",
    description: "Gerenciamento de times e colaboradores",
    icon: "Users",
  },
  sales: {
    key: "sales",
    name: "Vendas",
    description: "Gestão de vendas e pipeline comercial",
    icon: "ShoppingCart",
  },
  metrics: {
    key: "metrics",
    name: "Métricas e KPIs",
    description: "Indicadores de desempenho e metas",
    icon: "TrendingUp",
  },
  operational: {
    key: "operational",
    name: "Operacional",
    description: "Gestão de operações diárias",
    icon: "Settings",
  },
  basic_reports: {
    key: "basic_reports",
    name: "Relatórios Básicos",
    description: "Relatórios simples e visualizações",
    icon: "BarChart",
  },
  supervision: {
    key: "supervision",
    name: "Supervisão",
    description: "Supervisão de atividades e processos",
    icon: "Eye",
  },
  quality: {
    key: "quality",
    name: "Qualidade",
    description: "Controle de qualidade e padrões",
    icon: "CheckCircle",
  },
  clients: {
    key: "clients",
    name: "Clientes",
    description: "Gestão de clientes e relacionamento",
    icon: "UserCheck",
  },
  products: {
    key: "products",
    name: "Produtos",
    description: "Catálogo e gestão de produtos",
    icon: "Package",
  },
  delivery: {
    key: "delivery",
    name: "Entregas",
    description: "Gestão de entregas e logística",
    icon: "Truck",
  },
  routes: {
    key: "routes",
    name: "Rotas",
    description: "Planejamento de rotas de entrega",
    icon: "Map",
  },
  analysis: {
    key: "analysis",
    name: "Análises",
    description: "Análises de dados e insights",
    icon: "PieChart",
  },
};

export const POSITIONS: Position[] = [
  "CEO",
  "DIRETOR",
  "GERENTE",
  "SUB_GERENTE",
  "INSPETOR",
  "VENDEDOR",
  "ENTREGADOR",
  "ANALISTA",
];

export function getHierarchyByPosition(position: Position): HierarchyLevel {
  const level = Object.values(HIERARCHY_LEVELS).find(h => h.position === position);
  if (!level) throw new Error(`Invalid position: ${position}`);
  return level;
}

export function getAvailableModulesForPosition(position: Position): ModuleKey[] {
  const hierarchy = getHierarchyByPosition(position);
  return Object.keys(MODULES) as ModuleKey[];
}

export function getDefaultModulesForPosition(position: Position): ModuleKey[] {
  const hierarchy = getHierarchyByPosition(position);
  return hierarchy.defaultModules;
}
