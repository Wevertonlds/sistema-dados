import { Position } from "./auth";

export type GoalType = "BRUTA" | "LIQUIDA" | "CLIENTES" | "CUSTOM";
export type GoalDimension = "POSITION" | "STORE" | "DEPARTMENT";
export type GoalTimeframe = "DAILY" | "WEEKLY" | "MONTHLY" | "CUSTOM";

export interface Goal {
  id: string;
  name: string;
  value: number;
  type: GoalType;
  timeframe: GoalTimeframe;
  dimension: GoalDimension;
  
  // ID do alvo, dependendo da dimensão
  targetId: string; // Position, Store ID, or Department Name
  
  // Detalhes adicionais
  description?: string;
  
  // Metadados
  createdAt: string;
  createdBy: string;
}

export interface GoalProgress {
    goalId: string;
    currentValue: number;
    lastUpdated: string;
}