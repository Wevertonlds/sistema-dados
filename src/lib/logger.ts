import { User } from "@/types/auth";

const LOGS_STORAGE_KEY = "auth_logs";

export function getLogs(): any[] {
  // Retorna um array vazio, pois a funcionalidade de log foi removida.
  return [];
}

export function logAction(
  actor: User,
  action: string,
  details: Record<string, any> = {}
) {
  // Ação de log removida.
}