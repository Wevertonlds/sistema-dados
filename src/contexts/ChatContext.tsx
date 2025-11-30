import { createContext, useContext, useState, ReactNode, useCallback, useEffect } from "react";
import { useAuth } from "./AuthContext";
import { ChatSession, ChatMessage } from "@/types/chat";
import { toast as sonnerToast } from "sonner";

interface ChatContextType {
  isChatOpen: boolean;
  activeChatSession: ChatSession | null;
  openChat: (targetUserId: string, targetUserName: string) => void;
  closeChat: () => void;
  sendMessage: (text: string) => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

const CHAT_STORAGE_KEY = "chat_sessions";

function getChatSessionsFromStorage(): ChatSession[] {
  const sessionsJson = localStorage.getItem(CHAT_STORAGE_KEY);
  return sessionsJson ? JSON.parse(sessionsJson) : [];
}

function saveChatSessionsToStorage(sessions: ChatSession[]) {
  localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(sessions));
}

export function ChatProvider({ children }: { children: ReactNode }) {
  const { user, allUsers } = useAuth();
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activeChatSession, setActiveChatSession] = useState<ChatSession | null>(null);

  const loadSession = useCallback((userId1: string, userId2: string): ChatSession | null => {
    const sessions = getChatSessionsFromStorage();
    const session = sessions.find(s => 
      (s.userId1 === userId1 && s.userId2 === userId2) || 
      (s.userId1 === userId2 && s.userId2 === userId1)
    );
    return session || null;
  }, []);

  const openChat = useCallback((targetUserId: string, targetUserName: string) => {
    if (!user) {
      sonnerToast.error("Você precisa estar logado para iniciar um chat.");
      return;
    }

    const currentUserId = user.id;
    let session = loadSession(currentUserId, targetUserId);

    if (!session) {
      // Create new session
      session = {
        id: Math.random().toString(36).substr(2, 9),
        userId1: currentUserId,
        userId2: targetUserId,
        messages: [],
        lastUpdated: new Date().toISOString(),
      };
      const sessions = getChatSessionsFromStorage();
      saveChatSessionsToStorage([...sessions, session]);
    }

    setActiveChatSession(session);
    setIsChatOpen(true);
  }, [user, loadSession]);

  const closeChat = useCallback(() => {
    setIsChatOpen(false);
    setActiveChatSession(null);
  }, []);

  const sendMessage = useCallback((text: string) => {
    if (!user || !activeChatSession || text.trim() === "") return;

    const newMessage: ChatMessage = {
      id: Math.random().toString(36).substr(2, 9),
      senderId: user.id,
      senderName: user.fullName,
      text: text.trim(),
      timestamp: new Date().toISOString(),
    };

    const sessions = getChatSessionsFromStorage();
    const sessionIndex = sessions.findIndex(s => s.id === activeChatSession.id);

    if (sessionIndex !== -1) {
      const updatedSession = {
        ...sessions[sessionIndex],
        messages: [...sessions[sessionIndex].messages, newMessage],
        lastUpdated: new Date().toISOString(),
      };
      sessions[sessionIndex] = updatedSession;
      saveChatSessionsToStorage(sessions);
      setActiveChatSession(updatedSession);
    }
  }, [user, activeChatSession]);

  // Periodically refresh active session from storage to simulate real-time updates
  useEffect(() => {
    if (!activeChatSession || !user) return;

    const interval = setInterval(() => {
      const updatedSession = loadSession(activeChatSession.userId1, activeChatSession.userId2);
      if (updatedSession) {
        setActiveChatSession(updatedSession);
      }
    }, 2000); // Refresh every 2 seconds

    return () => clearInterval(interval);
  }, [activeChatSession, user, loadSession]);


  return (
    <ChatContext.Provider
      value={{
        isChatOpen,
        activeChatSession,
        openChat,
        closeChat,
        sendMessage,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);
  if (context === undefined) {
    throw new Error("useChat must be used within a ChatProvider");
  }
  return context;
}