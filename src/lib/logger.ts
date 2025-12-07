import { User } from "@/types/auth";

const LOGS_STORAGE_KEY = "auth_logs";

export interface LogEntry {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  action: string; // Ex: 'UPLOAD_FILE', 'SEND_CHAT_MESSAGE', 'CREATE_FOLDER'
  details: Record<string, any>;
}

export function getLogs(): LogEntry[] {
  try {
    const logsJson = localStorage.getItem(LOGS_STORAGE_KEY);
    return logsJson ? JSON.parse(logsJson) : [];
  } catch (e) {
    console.error("Failed to load logs", e);
    return [];
  }
}

export function logAction(
  actor: User,
  action: string,
  details: Record<string, any> = {}
) {
  // Função desativada conforme solicitação do usuário para evitar acúmulo de logs.
  // A integração real com o Supabase deve gerenciar logs no backend.
  return;
}
