import { MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useChat } from "@/contexts/ChatContext";
import { useAuth } from "@/contexts/AuthContext";
import { toast as sonnerToast } from "sonner";

export function ChatButton() {
  const { unreadCount, isChatOpen, openChat, activeChatSession, getLatestUnreadSessionTargetId } = useChat();
  const { user, allUsers } = useAuth();

  const handleOpenChat = () => {
    if (isChatOpen) {
      // Se o chat já estiver aberto, não faz nada.
      return;
    }

    if (!user) return;

    // 1. Tenta abrir a sessão com a mensagem não lida mais recente
    if (unreadCount > 0) {
        const targetUserId = getLatestUnreadSessionTargetId();
        const targetUser = allUsers.find(u => u.id === targetUserId);
        
        if (targetUser) {
            openChat(targetUser.id, targetUser.fullName);
            return;
        }
    }

    // 2. Se não houver mensagens não lidas, mas houver uma sessão ativa anterior, reabre-a.
    if (activeChatSession) {
        const targetUserId = activeChatSession.userId1 === user.id ? activeChatSession.userId2 : activeChatSession.userId1;
        const targetUser = allUsers.find(u => u.id === targetUserId);
        if (targetUser) {
            openChat(targetUser.id, targetUser.fullName);
            return;
        }
    }
    
    // 3. Se não houver nada para abrir, informa o usuário.
    sonnerToast.info("Nenhuma conversa ativa ou não lida para abrir. Use o botão 'Iniciar Chat' para começar uma nova.");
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