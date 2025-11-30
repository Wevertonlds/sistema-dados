import { PermissionLevel } from "@/types/auth";

export type PermissionLevel = "READ" | "WRITE" | "DELETE" | "FULL";

export interface Permission {
  key: string;
  name: string;
  description: string;
  levels: PermissionLevel[];
}

export const PERMISSIONS: Permission[] = [
  {
    key: "view_reports",
    name: "Visualizar Relatórios",
    description: "Permite acesso a relatórios e dashboards.",
    levels: ["READ"],
  },
  {
    key: "manage_inventory",
    name: "Gerenciar Estoque",
    description: "Permite adicionar, editar e remover produtos do estoque.",
    levels: ["READ", "WRITE", "DELETE"],
  },
  {
    key: "process_sales",
    name: "Processar Vendas",
    description: "Permite registrar novas vendas e transações.",
    levels: ["WRITE"],
  },
  {
    key: "manage_users",
    name: "Gerenciar Usuários",
    description: "Permite alterar cargos e status de outros usuários.",
    levels: ["FULL"],
  },
];