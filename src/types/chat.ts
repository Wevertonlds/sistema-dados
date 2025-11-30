export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: string;
}

export interface ChatSession {
  id: string;
  userId1: string;
  userId2: string;
  messages: ChatMessage[];
  lastUpdated: string;
}