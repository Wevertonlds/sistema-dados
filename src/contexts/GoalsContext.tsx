import { createContext, useContext, useState, ReactNode, useCallback, useEffect } from "react";
import { Goal, GoalProgress } from "@/types/goals";
import { useAuth } from "./AuthContext";
import { toast as sonnerToast } from "sonner";

interface GoalsContextType {
  goals: Goal[];
  goalProgress: GoalProgress[];
  createGoal: (goal: Omit<Goal, 'id' | 'createdAt' | 'createdBy'>) => Promise<void>;
  updateGoal: (goalId: string, data: Partial<Goal>) => Promise<void>;
  deleteGoal: (goalId: string) => Promise<void>;
  updateProgress: (goalId: string, currentValue: number) => Promise<void>;
}

const GoalsContext = createContext<GoalsContextType | undefined>(undefined);

const GOALS_STORAGE_KEY = "goals_data";
const PROGRESS_STORAGE_KEY = "goals_progress";

function getGoalsFromStorage(): Goal[] {
  return JSON.parse(localStorage.getItem(GOALS_STORAGE_KEY) || "[]");
}

function saveGoalsToStorage(goals: Goal[]) {
  localStorage.setItem(GOALS_STORAGE_KEY, JSON.stringify(goals));
}

function getProgressFromStorage(): GoalProgress[] {
  return JSON.parse(localStorage.getItem(PROGRESS_STORAGE_KEY) || "[]");
}

function saveProgressToStorage(progress: GoalProgress[]) {
  localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
}

export function GoalsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [goalProgress, setGoalProgress] = useState<GoalProgress[]>([]);

  const loadGoals = useCallback(() => {
    setGoals(getGoalsFromStorage());
    setGoalProgress(getProgressFromStorage());
  }, []);

  useEffect(() => {
    loadGoals();
  }, [loadGoals]);

  const createGoal = useCallback(async (goalData: Omit<Goal, 'id' | 'createdAt' | 'createdBy'>) => {
    if (!user) return;
    const newGoal: Goal = {
      ...goalData,
      id: Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString(),
      createdBy: user.id,
    };
    const updatedGoals = [...getGoalsFromStorage(), newGoal];
    saveGoalsToStorage(updatedGoals);
    setGoals(updatedGoals);
    sonnerToast.success("Meta criada com sucesso!");
  }, [user]);

  const updateGoal = useCallback(async (goalId: string, data: Partial<Goal>) => {
    const currentGoals = getGoalsFromStorage();
    const goalIndex = currentGoals.findIndex(g => g.id === goalId);
    if (goalIndex === -1) return;

    const updatedGoal = { ...currentGoals[goalIndex], ...data };
    currentGoals[goalIndex] = updatedGoal;
    saveGoalsToStorage(currentGoals);
    setGoals(currentGoals);
    sonnerToast.success("Meta atualizada com sucesso!");
  }, []);

  const deleteGoal = useCallback(async (goalId: string) => {
    const updatedGoals = getGoalsFromStorage().filter(g => g.id !== goalId);
    saveGoalsToStorage(updatedGoals);
    setGoals(updatedGoals);
    
    const updatedProgress = getProgressFromStorage().filter(p => p.goalId !== goalId);
    saveProgressToStorage(updatedProgress);
    setGoalProgress(updatedProgress);
    
    sonnerToast.warning("Meta excluída.");
  }, []);
  
  const updateProgress = useCallback(async (goalId: string, currentValue: number) => {
    const currentProgress = getProgressFromStorage();
    const progressIndex = currentProgress.findIndex(p => p.goalId === goalId);
    
    const newProgressEntry: GoalProgress = {
        goalId,
        currentValue,
        lastUpdated: new Date().toISOString(),
    };

    if (progressIndex !== -1) {
        currentProgress[progressIndex] = newProgressEntry;
    } else {
        currentProgress.push(newProgressEntry);
    }
    
    saveProgressToStorage(currentProgress);
    setGoalProgress(currentProgress);
    sonnerToast.info("Progresso da meta atualizado.");
  }, []);

  return (
    <GoalsContext.Provider
      value={{
        goals,
        goalProgress,
        createGoal,
        updateGoal,
        deleteGoal,
        updateProgress,
      }}
    >
      {children}
    </GoalsContext.Provider>
  );
}

export function useGoals() {
  const context = useContext(GoalsContext);
  if (context === undefined) {
    throw new Error("useGoals must be used within a GoalsProvider");
  }
  return context;
}