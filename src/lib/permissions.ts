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
    key: "manage_users",
    name: "Gerenciar Usuários",
    description: "Permite alterar cargos e status de outros usuários.",
    levels: ["VIEW", "EDIT", "FULL"],
  },
  {
    key: "manage_documents",
    name: "Gerenciar Documentos",
    description: "Permite criar, editar, excluir e gerenciar permissões de arquivos e pastas.",
    levels: ["VIEW", "INSERT", "UPLOAD", "DOWNLOAD", "EDIT", "DELETE", "FULL"],
  },
  {
    key: "view_audit_log",
    name: "Visualizar Log de Auditoria",
    description: "Permite acesso ao registro completo de atividades do sistema.",
    levels: ["VIEW"],
  },
];