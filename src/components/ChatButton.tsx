import { MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useChat } from "@/contexts/ChatContext";
import { useAuth } from "@/contexts/AuthContext";
import { toast as sonnerToast } from "sonner";

export function ChatButton() {
  const { unreadCount, isChatOpen, openChat, activeChatSession } = useChat();
  const { user, allUsers } = useAuth();

  const handleOpenChat = () => {
    if (isChatOpen) {
      // Se o chat já estiver aberto, não faz nada.
      return;
    }

    if (!user) return;

    // 1. Se houver uma sessão ativa (mesmo que fechada), reabre ela.
    if (activeChatSession) {
        const targetUserId = activeChatSession.userId1 === user.id ? activeChatSession.userId2 : activeChatSession.userId1;
        const targetUser = allUsers.find(u => u.id === targetUserId);
        if (targetUser) {
            openChat(targetUser.id, targetUser.fullName);
            return;
        }
    }
    
    // 2. Se houver mensagens não lidas, mas não há sessão ativa (ou a sessão ativa falhou),
    // o usuário deve ser direcionado a usar o modal de seleção de usuário.
    if (unreadCount > 0) {
        sonnerToast.info("Mensagens não lidas detectadas. Por favor, use o botão 'Iniciar Chat' para selecionar o contato e abrir a conversa.");
    } else {
        // Se não houver mensagens não lidas e nenhuma sessão ativa, o botão não deve fazer nada
        // ou abrir o modal de seleção (o que é feito pelo StartChatModal).
        sonnerToast.info("Nenhuma conversa ativa para reabrir.");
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