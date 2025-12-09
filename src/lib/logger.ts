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
  const newLog: LogEntry = {
    id: Math.random().toString(36).substr(2, 9),
    timestamp: new Date().toISOString(),
    actorId: actor.id,
    actorName: actor.fullName,
    action,
    details,
  };

  const currentLogs = getLogs();
  // Mantém apenas os 500 logs mais recentes para evitar sobrecarga
  const updatedLogs = [newLog, ...currentLogs].slice(0, 500); 
  
  localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(updatedLogs));
}