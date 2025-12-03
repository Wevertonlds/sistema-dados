export type HistoryEntryType = 
  | "Contratação"
  | "Promoção"
  | "Alteração Salarial"
  | "Feedback"
  | "Advertência"
  | "Férias"
  | "Desligamento"
  | "Outro";

export interface HistoryEntry {
  id: string;
  date: string;
  type: HistoryEntryType;
  description: string;
  authorId: string; // ID de quem registrou o evento
}

// --- Tipos para Capacitação e Certificação ---

export interface TrainingModule {
  id: string;
  title: string;
  description: string;
  videoUrl: string; // URL do vídeo educativo
  requiredScore: number; // Pontuação mínima para aprovação na prova (0-100)
  certificateTitle: string; // Título do certificado emitido
}

export interface QuizQuestion {
  id: string;
  text: string;
  options: string[];
  correctOptionIndex: number; // Índice da opção correta
}

export interface UserQuizAttempt {
  id: string;
  moduleId: string;
  attemptDate: string;
  score: number; // Pontuação obtida (0-100)
  passed: boolean;
}

export interface UserCertificate {
  id: string;
  moduleId: string;
  issueDate: string;
  certificateUrl: string; // URL simulada do certificado
}

export interface UserTrainingProgress {
  userId: string;
  moduleId: string;
  watched: boolean;
  attempts: UserQuizAttempt[];
  certificate?: UserCertificate;
}