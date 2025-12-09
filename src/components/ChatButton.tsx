import { MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useChat } from "@/contexts/ChatContext";
import { useAuth } from "@/contexts/AuthContext";
import { toast as sonnerToast } from "sonner";

export function ChatButton() {
  const { unreadCount, isChatOpen, openChat } = useChat();
  const { user, allUsers } = useAuth();

  // Function to open the chat with the user who sent the latest unread message
  const handleOpenChat = () => {
    if (isChatOpen) {
      // If chat is already open, do nothing or close it (we'll keep it open)
      return;
    }

    if (!user) return;

    // Find the session with the latest unread message
    const sessionsJson = localStorage.getItem("chat_sessions");
    const sessions = sessionsJson ? JSON.parse(sessionsJson) : [];

    const latestUnreadSession = sessions
      .filter((session: any) => 
        session.messages.some((msg: any) => msg.senderId !== user.id && !msg.read)
      )
      .sort((a: any, b: any) => new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime())[0];

    if (latestUnreadSession) {
      const targetUserId = latestUnreadSession.userId1 === user.id ? latestUnreadSession.userId2 : latestUnreadSession.userId1;
      const targetUser = allUsers.find(u => u.id === targetUserId);
      
      if (targetUser) {
        openChat(targetUser.id, targetUser.fullName);
      } else {
        sonnerToast.info("Nenhuma conversa ativa para abrir.");
      }
    } else {
      sonnerToast.info("Nenhuma mensagem não lida.");
    }
  };

  return (
    <Button 
      variant="outline" 
      size="icon" 
      className="relative shrink-0"
      onClick={handleOpenChat}
    >
      <MessageSquare className="h-4 w-4" />
      {unreadCount > 0 && (
        <Badge className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center rounded-full">
          {unreadCount}
        </Badge>
      )}
    </Button>
  );
}