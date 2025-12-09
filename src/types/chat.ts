export type PresenceStatus = "online" | "offline" | "away";

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: string;
  read: boolean; // New field to track if the message has been read by the recipient
}

export interface ChatSession {
  id: string;
  userId1: string;
  userId2: string;
  messages: ChatMessage[];
  lastUpdated: string;
}