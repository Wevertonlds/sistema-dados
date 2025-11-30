import { PermissionLevel } from "@/types/auth";

export const PERMISSIONS: { key: PermissionLevel; label: string }[] = [
  { key: "read", label: "Ler" },
  { key: "insert", label: "Inserir" },
  { key: "edit", label: "Editar" },
  { key: "delete", label: "Excluir" },
  { key: "upload", label: "Upload" },
  { key: "download", label: "Download" },
];