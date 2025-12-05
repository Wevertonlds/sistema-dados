import { PermissionLevel } from "@/types/auth";

export type DocItemType = "folder" | "file";
// DocPermissionLevel não é mais necessário, mas mantemos o tipo para referência se necessário.
export type DocPermissionLevel = "view" | "edit"; 

export interface AccessControl {
  userId: string;
  permission: PermissionLevel[]; // Alterado para array de PermissionLevel
}

export interface DocItem {
  id: string;
  name: string;
  type: DocItemType;
  parentId: string | null;
  createdAt: string;
  updatedAt: string;
  ownerId: string;
  accessControlList?: AccessControl[]; // Lista de usuários e suas permissões
  // File-specific properties
  fileType?: string; // e.g., 'pdf', 'xlsx', 'docx'
  size?: number; // in bytes
}