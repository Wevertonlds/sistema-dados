import { createContext, useContext, useState, ReactNode, useCallback, useEffect, useMemo } from "react";
import { useAuth } from "./AuthContext";
import { ChatSession, ChatMessage, PresenceStatus } from "@/types/chat";
import { toast as sonnerToast } from "sonner";
import { logAction } from "@/lib/logger";
import { supabase } from "@/lib/supabase";
import { syncEngine } from "@/lib/syncEngine";

interface ChatContextType {
  isChatOpen: boolean;
  activeChatSession: ChatSession | null;
  openChat: (targetUserId: string, targetUserName: string) => void;
  closeChat: () => void;
  sendMessage: (text: string) => void;
  unreadCount: number;
  getPresenceStatus: (userId: string) => PresenceStatus;
  getLatestUnreadSessionTargetId: () => string | null; // NOVO: Retorna o ID do alvo da última sessão não lida
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export function ChatProvider({ children }: { children: ReactNode }) {
  const { user, allUsers } = useAuth();
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activeChatSession, setActiveChatSession] = useState<ChatSession | null>(null);
  const [sessions, setSessions] = useState<ChatSession[]>([]);

  // --- Realtime Subscriptions & Data Loading ---

  // Helper para mapear mensagens do DB para o formato do App
  const mapDbMessageToAppMessage = (msg: any, currentUserId: string): ChatMessage => ({
    id: msg.id,
    senderId: msg.sender_id,
    senderName: allUsers.find(u => u.id === msg.sender_id)?.fullName || "Usuário",
    text: msg.text,
    timestamp: msg.timestamp,
    read: msg.read,
  });

  const loadMessages = useCallback(async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase.from('chat_messages')
        .select('*')
        .or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`)
        .order('timestamp', { ascending: true });

      if (error) throw error;

      const grouped: Record<string, ChatSession> = {};

      data.forEach((msg: any) => {
        const otherId = msg.sender_id === user.id ? msg.recipient_id : msg.sender_id;
        const sessionId = [user.id, otherId].sort().join('_');

        if (!grouped[sessionId]) {
          grouped[sessionId] = {
            id: sessionId,
            userId1: user.id,
            userId2: otherId,
            messages: [],
            lastUpdated: msg.timestamp
          };
        }

        grouped[sessionId].messages.push(mapDbMessageToAppMessage(msg, user.id));
        grouped[sessionId].lastUpdated = msg.timestamp;
      });

      const newSessions = Object.values(grouped);
      setSessions(newSessions);
      
      // Se a sessão ativa mudou (ex: nova mensagem chegou), atualiza o activeChatSession
      if (activeChatSession) {
          const updatedActiveSession = newSessions.find(s => s.id === activeChatSession.id);
          if (updatedActiveSession) {
              setActiveChatSession(updatedActiveSession);
          }
      }

    } catch (e) {
      console.warn("Error loading chat messages (offline?)", e);
    }
  }, [user, allUsers, activeChatSession]);

  useEffect(() => {
    loadMessages();

    if (!user) return;

    // Realtime Subscription
    const channel = supabase.channel('chat_updates')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' },
        (payload) => {
          const newMsg = payload.new;
          if (newMsg.sender_id === user.id || newMsg.recipient_id === user.id) {
            // Recarrega mensagens para atualizar o estado
            loadMessages();
          }
        })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'chat_messages' },
        (payload) => {
          const updatedMsg = payload.new;
          if (updatedMsg.sender_id === user.id || updatedMsg.recipient_id === user.id) {
            // Recarrega mensagens para atualizar o estado (principalmente para marcar como lida)
            loadMessages();
          }
        })
      .subscribe();

    return () => { supabase.removeChannel(channel); };

  }, [user, loadMessages]);


  // --- Actions ---

  const markMessagesAsRead = useCallback((sessionId: string) => {
    if (!user) return;
    
    const session = sessions.find(s => s.id === sessionId);
    if (!session) return;

    const unreadMsgs = session.messages.filter(m => m.senderId !== user.id && !m.read);
    
    if (unreadMsgs.length > 0) {
        // Atualiza o DB para marcar como lida
        const unreadIds = unreadMsgs.map(m => m.id);
        supabase.from('chat_messages')
            .update({ read: true })
            .in('id', unreadIds)
            .then(({ error }) => {
                if (error) console.error("Failed to mark messages as read:", error);
            });
            
        // Otimisticamente atualiza o estado local (opcional, mas ajuda na UX)
        setSessions(prevSessions => prevSessions.map(s => {
            if (s.id === sessionId) {
                return {
                    ...s,
                    messages: s.messages.map(m => unreadIds.includes(m.id) ? { ...m, read: true } : m)
                };
            }
            return s;
        }));
    }
  }, [user, sessions]);


  const openChat = useCallback((targetUserId: string, targetUserName: string) => {
    if (!user) {
      sonnerToast.error("Você precisa estar logado para iniciar um chat.");
      return;
    }

    const sessionId = [user.id, targetUserId].sort().join('_');
    let session = sessions.find(s => s.id === sessionId);

    if (!session) {
      session = {
        id: sessionId,
        userId1: user.id,
        userId2: targetUserId,
        messages: [],
        lastUpdated: new Date().toISOString()
      };
      // Adiciona a nova sessão ao estado local
      setSessions(prev => [...prev, session!]);
    }

    setActiveChatSession(session);
    setIsChatOpen(true);

    // Marca as mensagens como lidas
    markMessagesAsRead(sessionId);

  }, [user, sessions, markMessagesAsRead]);

  const closeChat = useCallback(() => {
    setIsChatOpen(false);
    // Não limpamos activeChatSession imediatamente para que o ChatButton possa reabri-lo
    // setActiveChatSession(null); 
  }, []);

  const sendMessage = useCallback(async (text: string) => {
    if (!user || !activeChatSession || text.trim() === "") return;

    const recipientId = activeChatSession.userId2 === user.id ? activeChatSession.userId1 : activeChatSession.userId2;
    
    const newMessage = {
      id: Math.random().toString(36).substr(2, 9),
      sender_id: user.id,
      recipient_id: recipientId,
      text: text.trim(),
      timestamp: new Date().toISOString(),
      read: false,
    };

    // Optimistic Update
    const optimisticMessage: ChatMessage = {
        id: newMessage.id,
        senderId: user.id,
        senderName: user.fullName,
        text: newMessage.text,
        timestamp: newMessage.timestamp,
        read: false
    };

    setActiveChatSession(prev => prev ? {
        ...prev, 
        messages: [...prev.messages, optimisticMessage],
        lastUpdated: newMessage.timestamp
    } : null);

    setSessions(prevSessions => prevSessions.map(s => {
        if (s.id === activeChatSession.id) {
            return {
                ...s,
                messages: [...s.messages, optimisticMessage],
                lastUpdated: newMessage.timestamp
            };
        }
        return s;
    }));

    await syncEngine.addToQueue('chat_messages', 'CREATE', newMessage);

    logAction(user, "SEND_CHAT_MESSAGE", { recipientId: recipientId });

  }, [user, activeChatSession]);

  const unreadCount = useMemo(() => {
    if (!user) return 0;
    return sessions.reduce((total, session) => {
      return total + session.messages.filter(m => m.senderId !== user.id && !m.read).length;
    }, 0);
  }, [sessions, user]);

  const getPresenceStatus = useCallback((userId: string): PresenceStatus => {
    // Stub for now, could be implemented with Supabase Presence
    return "offline";
  }, []);
  
  const getLatestUnreadSessionTargetId = useCallback((): string | null => {
    if (!user) return null;

    // 1. Filtra sessões com mensagens não lidas
    const unreadSessions = sessions.filter(session => 
        session.messages.some(msg => msg.senderId !== user.id && !msg.read)
    );

    if (unreadSessions.length === 0) return null;

    // 2. Encontra a sessão com a última atualização mais recente
    const latestSession = unreadSessions.sort((a, b) => 
        new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime()
    )[0];

    // 3. Retorna o ID do outro usuário na sessão
    return latestSession.userId1 === user.id ? latestSession.userId2 : latestSession.userId1;
  }, [sessions, user]);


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
        getLatestUnreadSessionTargetId,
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