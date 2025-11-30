import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Check, ChevronsUpDown, MessageSquarePlus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useChat } from "@/contexts/ChatContext";
import { User } from "@/types/auth";

export function StartChatModal() {
  const { allUsers, user: currentUser } = useAuth();
  const { openChat, isChatOpen } = useChat();
  const [open, setOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const availableUsers = useMemo(() => {
    return allUsers.filter(u => u.id !== currentUser?.id && u.canUseChat);
  }, [allUsers, currentUser]);

  const handleSelectUser = (user: User) => {
    setSelectedUser(user);
    setOpen(false);
    openChat(user.id, user.fullName);
  };

  if (!currentUser?.canUseChat) return null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          role="combobox"
          aria-expanded={open}
          className="gap-2"
          disabled={availableUsers.length === 0 || isChatOpen}
        >
          <MessageSquarePlus className="w-4 h-4" />
          <span className="hidden md:inline">Iniciar Chat</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-0">
        <Command>
          <CommandInput placeholder="Buscar usuário..." />
          <CommandList>
            <CommandEmpty>Nenhum usuário disponível para chat.</CommandEmpty>
            <CommandGroup heading="Usuários Ativos no Chat">
              {availableUsers.map((user) => (
                <CommandItem
                  key={user.id}
                  value={user.fullName}
                  onSelect={() => handleSelectUser(user)}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      selectedUser?.id === user.id ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {user.fullName} ({user.position})
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}