import { PermissionLevel } from "@/types/auth";

export type PermissionLevel = "VIEW" | "INSERT" | "EDIT" | "DELETE" | "UPLOAD" | "DOWNLOAD" | "FULL";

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
    levels: ["VIEW", "DOWNLOAD"],
  },
  {
    key: "manage_inventory",
    name: "Gerenciar Estoque",
    description: "Permite adicionar, editar e remover produtos do estoque.",
    levels: ["VIEW", "INSERT", "EDIT", "DELETE", "UPLOAD", "DOWNLOAD"],
  },
  {
    key: "process_sales",
    name: "Processar Vendas",
    description: "Permite registrar novas vendas e transações.",
    levels: ["VIEW", "INSERT"],
  },
  {
    key: "manage_users",
    name: "Gerenciar Usuários",
    description: "Permite alterar cargos e status de outros usuários.",
    levels: ["VIEW", "EDIT", "FULL"],
  },
];