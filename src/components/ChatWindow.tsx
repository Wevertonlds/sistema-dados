import { useState, useEffect, useRef, useMemo } from "react";
import { useChat } from "@/contexts/ChatContext";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, X, MessageSquare } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { format } from "date-fns";
import { PresenceStatus } from "@/types/chat";
import { cn } from "@/lib/utils";

function PresenceIndicator({ status }: { status: PresenceStatus }) {
    const colorClass = useMemo(() => {
        switch (status) {
            case "online": return "bg-success";
            case "away": return "bg-warning";
            case "offline": return "bg-muted-foreground";
            default: return "bg-muted-foreground";
        }
    }, [status]);

    const label = useMemo(() => {
        switch (status) {
            case "online": return "Online";
            case "away": return "Ausente";
            case "offline": return "Offline";
            default: return "Offline";
        }
    }, [status]);

    return (
        <div className="flex items-center gap-1 text-xs font-normal text-primary-foreground/80">
            <span className={cn("h-2 w-2 rounded-full", colorClass)} />
            {label}
        </div>
    );
}

// Função auxiliar para detectar e renderizar URLs
function renderMessageContent(text: string) {
    // Regex simples para detectar URLs (http/https)
    const urlRegex = /(\b(https?|ftp|file):\/\/[-A-Z0-9+&@#/%?=~_|!:,.;]*[-A-Z0-9+&@#/%=~_|])/gi;
    
    const parts = text.split(urlRegex);
    
    return parts.map((part, index) => {
        if (part.match(urlRegex)) {
            // É uma URL
            return (
                <a 
                    key={index} 
                    href={part} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="text-blue-300 underline break-all"
                >
                    {part}
                </a>
            );
        }
        // É texto normal
        return <span key={index}>{part}</span>;
    });
}

export function ChatWindow() {
  const { isChatOpen, activeChatSession, closeChat, sendMessage, getPresenceStatus } = useChat();
  const { user, allUsers } = useAuth();
  const [messageInput, setMessageInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(scrollToBottom, [activeChatSession?.messages.length]);

  if (!isChatOpen || !activeChatSession || !user) return null;

  const targetUserId = activeChatSession.userId1 === user.id ? activeChatSession.userId2 : activeChatSession.userId1;
  const targetUser = allUsers.find(u => u.id === targetUserId);
  const targetUserName = targetUser?.fullName || "Usuário Desconhecido";
  const targetUserStatus = getPresenceStatus(targetUserId);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (messageInput.trim()) {
      sendMessage(messageInput);
      setMessageInput("");
    }
  };

  return (
    <Card className="fixed bottom-4 right-4 w-full max-w-sm shadow-2xl z-50 flex flex-col h-[450px]">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 border-b bg-primary text-primary-foreground rounded-t-lg">
        <div className="overflow-hidden">
            <CardTitle className="text-lg flex items-center gap-2 whitespace-nowrap overflow-hidden text-ellipsis">
            <MessageSquare className="w-5 h-5 shrink-0" />
            Chat com {targetUserName}
            </CardTitle>
            <PresenceIndicator status={targetUserStatus} />
        </div>
        <Button variant="ghost" size="icon" onClick={closeChat} className="text-primary-foreground hover:bg-primary/80 shrink-0">
          <X className="w-5 h-5" />
        </Button>
      </CardHeader>
      
      <CardContent className="flex-1 p-4 overflow-hidden">
        <ScrollArea className="h-full pr-4">
          <div className="space-y-4">
            {activeChatSession.messages.length === 0 ? (
              <div className="text-center text-muted-foreground pt-10">
                Inicie a conversa!
              </div>
            ) : (
              activeChatSession.messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.senderId === user.id ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[80%] p-3 rounded-lg shadow-md ${
                      msg.senderId === user.id
                        ? "bg-primary text-primary-foreground rounded-br-none"
                        : "bg-muted text-foreground rounded-tl-none"
                    }`}
                  >
                    <p className="text-xs font-bold mb-1">
                      {msg.senderId === user.id ? "Você" : msg.senderName}
                    </p>
                    <p className="text-sm whitespace-pre-wrap">
                        {renderMessageContent(msg.text)}
                    </p>
                    <p className="text-[10px] mt-1 opacity-70 text-right">
                      {format(new Date(msg.timestamp), "HH:mm")}
                    </p>
                  </div>
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>
      </CardContent>

      <CardFooter className="p-4 border-t">
        <form onSubmit={handleSend} className="flex w-full gap-2">
          <Input
            placeholder="Digite sua mensagem..."
            value={messageInput}
            onChange={(e) => setMessageInput(e.target.value)}
            autoFocus
          />
          <Button type="submit" size="icon" disabled={!messageInput.trim()}>
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </CardFooter>
    </Card>
  );
}