import { User, LogEntry } from "@/types/auth";

const LOGS_STORAGE_KEY = "auth_logs";

export function getLogs(): LogEntry[] {
  const logsJson = localStorage.getItem(LOGS_STORAGE_KEY);
  return logsJson ? JSON.parse(logsJson) : [];
}

export function logAction(
  actor: User,
  action: string,
  details: Record<string, any> = {}
) {
  const logs = getLogs();
  const newLog: LogEntry = {
    id: Math.random().toString(36).substr(2, 9),
    timestamp: new Date().toISOString(),
    actorId: actor.id,
    actorName: actor.fullName,
    action,
    details,
  };
  logs.unshift(newLog); // Add new log to the beginning
  localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(logs));
}