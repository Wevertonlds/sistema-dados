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
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export function ChatProvider({ children }: { children: ReactNode }) {
  const { user, allUsers } = useAuth();
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activeChatSession, setActiveChatSession] = useState<ChatSession | null>(null);
  const [sessions, setSessions] = useState<ChatSession[]>([]);

  // --- Realtime Subscriptions & Data Loading ---

  // Load messages from DB on startup
  const loadMessages = useCallback(async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase.from('chat_messages')
        .select('*')
        .or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`);

      if (error) throw error;

      // Group by user pair to form "sessions"
      const grouped: Record<string, ChatSession> = {};

      data.forEach((msg: any) => {
        const otherId = msg.sender_id === user.id ? msg.recipient_id : msg.sender_id;
        const sessionId = [user.id, otherId].sort().join('_'); // Unique session ID for pair

        if (!grouped[sessionId]) {
          grouped[sessionId] = {
            id: sessionId,
            userId1: user.id,
            userId2: otherId,
            messages: [],
            lastUpdated: new Date().toISOString()
          };
        }

        grouped[sessionId].messages.push({
          id: msg.id,
          senderId: msg.sender_id,
          senderName: allUsers.find(u => u.id === msg.sender_id)?.fullName || "User",
          text: msg.text,
          timestamp: msg.timestamp,
          read: msg.read
        });
      });

      // Sort messages
      Object.values(grouped).forEach(s => s.messages.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()));

      setSessions(Object.values(grouped));
    } catch (e) {
      console.warn("Error loading chat messages (offline?)", e);
      // Load from local sync queue or optimistic?
    }
  }, [user, allUsers]);

  useEffect(() => {
    loadMessages();

    if (!user) return;

    // Realtime Subscription
    const channel = supabase.channel('chat_updates')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' },
        (payload) => {
          const newMsg = payload.new;
          if (newMsg.sender_id === user.id || newMsg.recipient_id === user.id) {
            // Refresh messages
            loadMessages();
          }
        })
      .subscribe();

    return () => { supabase.removeChannel(channel); };

  }, [user, loadMessages]);


  // --- Actions ---

  const openChat = useCallback((targetUserId: string, targetUserName: string) => {
    if (!user) {
      sonnerToast.error("Você precisa estar logado para iniciar um chat.");
      return;
    }

    // Find existing session or create empty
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
    }

    setActiveChatSession(session);
    setIsChatOpen(true);

    // Mark as read (update DB)
    const unreadMsgs = session.messages.filter(m => m.senderId !== user.id && !m.read);
    unreadMsgs.forEach(m => {
      // syncEngine.addToQueue('chat_messages', 'UPDATE', { id: m.id, read: true }); 
      // Better to use a batch update or loop
      supabase.from('chat_messages').update({ read: true }).eq('id', m.id).then();
    });

  }, [user, sessions]);

  const closeChat = useCallback(() => {
    setIsChatOpen(false);
    setActiveChatSession(null);
  }, []);

  const sendMessage = useCallback(async (text: string) => {
    if (!user || !activeChatSession || text.trim() === "") return;

    const newMessage = {
      id: Math.random().toString(36).substr(2, 9),
      sender_id: user.id,
      recipient_id: activeChatSession.userId2 === user.id ? activeChatSession.userId1 : activeChatSession.userId2,
      text: text.trim(),
      timestamp: new Date().toISOString(),
      read: false,
    };

    // Optimistic Update
    const sessionIndex = sessions.findIndex(s => s.id === activeChatSession.id);
    const updatedSession = {
      ...activeChatSession, messages: [
        ...activeChatSession.messages,
        {
          id: newMessage.id,
          senderId: user.id,
          senderName: user.fullName,
          text: newMessage.text,
          timestamp: newMessage.timestamp,
          read: false
        }
      ]
    };

    setActiveChatSession(updatedSession);
    if (sessionIndex >= 0) {
      const newSessions = [...sessions];
      newSessions[sessionIndex] = updatedSession;
      setSessions(newSessions);
    } else {
      setSessions([...sessions, updatedSession]);
    }

    await syncEngine.addToQueue('chat_messages', 'CREATE', newMessage);

    logAction(user, "SEND_CHAT_MESSAGE", { recipientId: newMessage.recipient_id });

  }, [user, activeChatSession, sessions, allUsers]);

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