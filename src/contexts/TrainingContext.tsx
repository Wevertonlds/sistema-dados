import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { TrainingModule, UserTrainingProgress, UserQuizAttempt, UserCertificate } from "@/types/hr";
import { useAuth } from "./AuthContext";
import { toast as sonnerToast } from "sonner";

interface TrainingContextType {
  modules: TrainingModule[];
  getUserProgress: (userId: string) => UserTrainingProgress[];
  markVideoWatched: (userId: string, moduleId: string) => void;
  submitQuizAttempt: (userId: string, moduleId: string, score: number) => void;
  issueCertificate: (userId: string, moduleId: string) => void;
}

const TrainingContext = createContext<TrainingContextType | undefined>(undefined);

const MODULES_STORAGE_KEY = "training_modules";
const PROGRESS_STORAGE_KEY = "user_training_progress";

// --- Dados Iniciais de Exemplo ---
const INITIAL_MODULES: TrainingModule[] = [
  {
    id: "mod_1",
    title: "Boas Práticas de Atendimento ao Cliente",
    description: "Aprenda as técnicas essenciais para um atendimento de excelência no varejo farmacêutico.",
    videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ", // Rickroll para simulação
    requiredScore: 70,
    certificateTitle: "Certificado de Atendimento ao Cliente",
  },
  {
    id: "mod_2",
    title: "Gestão de Estoque e Validade",
    description: "Treinamento sobre controle de inventário, FIFO e prevenção de perdas.",
    videoUrl: "https://www.youtube.com/embed/s_6g-2_4_gQ",
    requiredScore: 80,
    certificateTitle: "Certificado de Gestão de Inventário",
  },
];

function getModulesFromStorage(): TrainingModule[] {
  const saved = localStorage.getItem(MODULES_STORAGE_KEY);
  if (saved) return JSON.parse(saved);
  localStorage.setItem(MODULES_STORAGE_KEY, JSON.stringify(INITIAL_MODULES));
  return INITIAL_MODULES;
}

function getProgressFromStorage(): UserTrainingProgress[] {
  const saved = localStorage.getItem(PROGRESS_STORAGE_KEY);
  return saved ? JSON.parse(saved) : [];
}

function saveProgressToStorage(progress: UserTrainingProgress[]) {
  localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
}

export function TrainingProvider({ children }: { children: ReactNode }) {
  const { user: currentUser } = useAuth();
  const [modules, setModules] = useState<TrainingModule[]>(getModulesFromStorage);
  const [allProgress, setAllProgress] = useState<UserTrainingProgress[]>(getProgressFromStorage);

  const getUserProgress = useCallback((userId: string): UserTrainingProgress[] => {
    return modules.map(module => {
      const progress = allProgress.find(p => p.userId === userId && p.moduleId === module.id);
      return progress || { userId, moduleId: module.id, watched: false, attempts: [] };
    });
  }, [modules, allProgress]);

  const updateProgress = useCallback((userId: string, moduleId: string, updateFn: (progress: UserTrainingProgress) => UserTrainingProgress) => {
    setAllProgress(prev => {
      const existingIndex = prev.findIndex(p => p.userId === userId && p.moduleId === moduleId);
      
      let newProgress: UserTrainingProgress;
      if (existingIndex !== -1) {
        newProgress = updateFn(prev[existingIndex]);
        const newAllProgress = [...prev];
        newAllProgress[existingIndex] = newProgress;
        saveProgressToStorage(newAllProgress);
        return newAllProgress;
      } else {
        const initialProgress: UserTrainingProgress = { userId, moduleId, watched: false, attempts: [] };
        newProgress = updateFn(initialProgress);
        const newAllProgress = [...prev, newProgress];
        saveProgressToStorage(newAllProgress);
        return newAllProgress;
      }
    });
  }, []);

  const markVideoWatched = useCallback((userId: string, moduleId: string) => {
    updateProgress(userId, moduleId, (progress) => ({ ...progress, watched: true }));
    sonnerToast.success("Vídeo marcado como assistido!");
  }, [updateProgress]);

  const submitQuizAttempt = useCallback((userId: string, moduleId: string, score: number) => {
    const module = modules.find(m => m.id === moduleId);
    if (!module) return;

    const passed = score >= module.requiredScore;
    const newAttempt: UserQuizAttempt = {
      id: Math.random().toString(36).substr(2, 9),
      moduleId,
      attemptDate: new Date().toISOString(),
      score,
      passed,
    };

    updateProgress(userId, moduleId, (progress) => ({
      ...progress,
      attempts: [...progress.attempts, newAttempt].sort((a, b) => new Date(b.attemptDate).getTime() - new Date(a.attemptDate).getTime()),
    }));

    if (passed) {
      sonnerToast.success("Prova concluída com sucesso!", { description: `Pontuação: ${score}%. Você pode emitir o certificado.` });
    } else {
      sonnerToast.warning("Prova não aprovada.", { description: `Pontuação: ${score}%. Tente novamente.` });
    }
  }, [updateProgress, modules]);

  const issueCertificate = useCallback((userId: string, moduleId: string) => {
    const module = modules.find(m => m.id === moduleId);
    if (!module) return;

    const newCertificate: UserCertificate = {
      id: Math.random().toString(36).substr(2, 9),
      moduleId,
      issueDate: new Date().toISOString(),
      certificateUrl: `/certificate/${userId}/${moduleId}`, // URL simulada
    };

    updateProgress(userId, moduleId, (progress) => ({
      ...progress,
      certificate: newCertificate,
    }));
    
    sonnerToast.success("Certificado emitido!", { description: `O certificado para ${module.title} foi gerado.` });
  }, [updateProgress, modules]);

  return (
    <TrainingContext.Provider
      value={{
        modules,
        getUserProgress,
        markVideoWatched,
        submitQuizAttempt,
        issueCertificate,
      }}
    >
      {children}
    </TrainingContext.Provider>
  );
}

export function useTraining() {
  const context = useContext(TrainingContext);
  if (context === undefined) {
    throw new Error("useTraining must be used within a TrainingProvider");
  }
  return context;
}