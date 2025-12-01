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