import { Position } from "./auth";

export type GoalType = "BRUTA" | "LIQUIDA" | "CLIENTES" | "CUSTOM";
export type GoalDimension = "POSITION" | "STORE" | "DEPARTMENT";
export type GoalTimeframe = "DAILY" | "WEEKLY" | "MONTHLY" | "CUSTOM";

export interface Goal {
  id: string;
  name: string;
  
  // O valor final que a meta representa (pode ser bruto, líquido, ou clientes)
  value: number; 
  
  // Novos campos para metas financeiras
  grossValue?: number; // Valor da Meta Bruta (se aplicável)
  netPercentage?: number; // Percentual de Meta Líquida (se aplicável)
  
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