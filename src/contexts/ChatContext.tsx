import { createContext, useContext, useState, ReactNode, useCallback, useEffect, useMemo } from "react";
import { useAuth } from "./AuthContext";
import { ChatSession, ChatMessage, PresenceStatus } from "@/types/chat";
import { toast as sonnerToast } from "sonner";
import { logAction } from "@/lib/logger"; // Importando o logger

interface ChatContextType {
  isChatOpen: boolean;
  activeChatSession: ChatSession | null;
  openChat: (targetUserId: string, targetUserName: string) => void;
  closeChat: () => void;
  sendMessage: (text: string) => void;
  unreadCount: number;
  getPresenceStatus: (userId: string) => PresenceStatus;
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

// --- Presence Simulation ---
const PRESENCE_KEY = "user_presence";

function getPresenceStatus(userId: string): PresenceStatus {
  const presenceMap = JSON.parse(localStorage.getItem(PRESENCE_KEY) || "{}");
  // Simulate presence based on user ID for consistency
  if (userId.endsWith('1')) return "online";
  if (userId.endsWith('2')) return "away";
  return presenceMap[userId] || "offline";
}

// ---------------------------

export function ChatProvider({ children }: { children: ReactNode }) {
  const { user, allUsers } = useAuth(); // Chamada useAuth aqui
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activeChatSession, setActiveChatSession] = useState<ChatSession | null>(null);
  const [refreshKey, setRefreshKey] = useState(0); // Force refresh for unread count

  const loadSession = useCallback((userId1: string, userId2: string): ChatSession | null => {
    const sessions = getChatSessionsFromStorage();
    const session = sessions.find(s => 
      (s.userId1 === userId1 && s.userId2 === userId2) || 
      (s.userId1 === userId2 && s.userId2 === userId1)
    );
    return session || null;
  }, []);

  const markMessagesAsRead = useCallback((session: ChatSession) => {
    if (!user) return session;

    let hasUnread = false;
    const updatedMessages = session.messages.map(msg => {
      if (msg.senderId !== user.id && !msg.read) {
        hasUnread = true;
        return { ...msg, read: true };
      }
      return msg;
    });

    if (hasUnread) {
      const sessions = getChatSessionsFromStorage();
      const sessionIndex = sessions.findIndex(s => s.id === session.id);
      if (sessionIndex !== -1) {
        const updatedSession = { ...session, messages: updatedMessages };
        sessions[sessionIndex] = updatedSession;
        saveChatSessionsToStorage(sessions);
        setRefreshKey(prev => prev + 1); // Trigger global refresh
        return updatedSession;
      }
    }
    return session;
  }, [user]);

  const openChat = useCallback((targetUserId: string, targetUserName: string) => {
    if (!user) {
      sonnerToast.error("Você precisa estar logado para iniciar um chat.");
      return;
    }

    const currentUserId = user.id;
    let session = loadSession(currentUserId, targetUserId);

    if (!session) {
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

    // Mark messages as read when opening the chat
    const updatedSession = markMessagesAsRead(session);
    setActiveChatSession(updatedSession);
    setIsChatOpen(true);
  }, [user, loadSession, markMessagesAsRead]);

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
      read: false, // A mensagem é não lida para o destinatário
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
      setRefreshKey(prev => prev + 1); // Trigger global refresh
      
      // LOG DA AÇÃO DE CHAT
      const targetUserId = activeChatSession.userId1 === user.id ? activeChatSession.userId2 : activeChatSession.userId1;
      const targetUser = allUsers.find(u => u.id === targetUserId);
      logAction(user, "SEND_CHAT_MESSAGE", { recipient: targetUser?.fullName, messagePreview: text.substring(0, 50) });
    }
  }, [user, activeChatSession, allUsers]);

  // Calculate total unread messages for the current user
  const unreadCount = useMemo(() => {
    if (!user) return 0;
    const sessions = getChatSessionsFromStorage();
    return sessions.reduce((total, session) => {
      // Considera apenas sessões onde o usuário atual é um dos participantes
      if (session.userId1 === user.id || session.userId2 === user.id) {
        const unreadInSession = session.messages.filter(
          msg => msg.senderId !== user.id && !msg.read
        ).length;
        return total + unreadInSession;
      }
      return total;
    }, 0);
  // A dependência `refreshKey` força o recálculo quando necessário
  }, [user, refreshKey]);

  // Periodically refresh active session from storage to simulate real-time updates
  useEffect(() => {
    if (!activeChatSession || !user) return;

    const interval = setInterval(() => {
      const updatedSession = loadSession(activeChatSession.userId1, activeChatSession.userId2);
      if (updatedSession) {
        const currentMessages = activeChatSession.messages.length;
        const newMessages = updatedSession.messages.length;

        if (newMessages > currentMessages) {
            const sessionWithRead = markMessagesAsRead(updatedSession);
            setActiveChatSession(sessionWithRead);
        } else {
            setActiveChatSession(updatedSession);
        }
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [activeChatSession, user, loadSession, markMessagesAsRead]);

  // --- NOVO: Verificação global de notificações ---
  useEffect(() => {
    if (!user) return;

    const notificationInterval = setInterval(() => {
      const sessions = getChatSessionsFromStorage();
      const currentUnread = sessions.reduce((total, session) => {
        if (session.userId1 === user.id || session.userId2 === user.id) {
          const unreadInSession = session.messages.filter(
            msg => msg.senderId !== user.id && !msg.read
          ).length;
          return total + unreadInSession;
        }
        return total;
      }, 0);

      // Se a contagem de não lidos no storage for diferente da contagem em tela, força a atualização
      if (currentUnread !== unreadCount) {
        setRefreshKey(prev => prev + 1);
      }
    }, 3000); // Verifica a cada 3 segundos

    return () => clearInterval(notificationInterval);
  }, [user, unreadCount]);


  return (
    <ChatContext.Provider
      value={{
        isChatOpen,
        activeChatSession,
        openChat,
        closeChat,
        sendMessage,
        unreadCount,
        getPresenceStatus,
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