import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageSquarePlus, Users, Store, Check, ArrowLeft } from "lucide-react";
import { cn, formatPosition } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useChat } from "@/contexts/ChatContext";
import { User, Position } from "@/types/auth";
import { Store as StoreType } from "@/lib/stores";
import { POSITIONS } from "@/lib/hierarchy";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

// --- Sub-componentes para as abas ---

interface UserListProps {
  users: User[];
  onSelectUser: (user: User) => void;
}

function UserList({ users, onSelectUser }: UserListProps) {
  return (
    <CommandList>
      <CommandEmpty>Nenhum usuário encontrado.</CommandEmpty>
      <CommandGroup heading="Usuários">
        {users.map((user) => (
          <CommandItem
            key={user.id}
            value={user.fullName}
            onSelect={() => onSelectUser(user)}
            className="cursor-pointer"
          >
            <Check className="mr-2 h-4 w-4 opacity-0" />
            {user.fullName} ({formatPosition(user.position)})
          </CommandItem>
        ))}
      </CommandGroup>
    </CommandList>
  );
}

function SearchByPosition({ availableUsers, onSelectUser }: { availableUsers: User[], onSelectUser: (user: User) => void }) {
  const [activePosition, setActivePosition] = useState<Position | null>(null);

  const usersByPosition = useMemo(() => {
    return availableUsers.filter(u => u.position === activePosition);
  }, [availableUsers, activePosition]);

  if (activePosition) {
    return (
      <div className="space-y-2">
        <Button variant="ghost" size="sm" onClick={() => setActivePosition(null)} className="gap-2">
          <ArrowLeft className="w-4 h-4" />
          Voltar para Cargos
        </Button>
        <Command>
          <CommandInput placeholder={`Buscar em ${formatPosition(activePosition)}...`} />
          <UserList users={usersByPosition} onSelectUser={onSelectUser} />
        </Command>
      </div>
    );
  }

  return (
    <Command>
      <CommandInput placeholder="Buscar cargo..." />
      <CommandList>
        <CommandEmpty>Nenhum cargo encontrado.</CommandEmpty>
        <CommandGroup heading="Cargos">
          {POSITIONS.map((position) => {
            const count = availableUsers.filter(u => u.position === position).length;
            if (count === 0) return null;
            return (
              <CommandItem
                key={position}
                value={position}
                onSelect={() => setActivePosition(position)}
                className="flex justify-between cursor-pointer"
              >
                {formatPosition(position)}
                <span className="text-muted-foreground text-sm">({count})</span>
              </CommandItem>
            );
          })}
        </CommandGroup>
      </CommandList>
    </Command>
  );
}

function SearchByStore({ availableUsers, stores, onSelectUser }: { availableUsers: User[], stores: StoreType[], onSelectUser: (user: User) => void }) {
  const [activeStore, setActiveStore] = useState<StoreType | null>(null);

  const usersInStore = useMemo(() => {
    if (!activeStore) return [];
    return availableUsers.filter(u => u.storeIds?.includes(activeStore.id));
  }, [availableUsers, activeStore]);

  if (activeStore) {
    return (
      <div className="space-y-2">
        <Button variant="ghost" size="sm" onClick={() => setActiveStore(null)} className="gap-2">
          <ArrowLeft className="w-4 h-4" />
          Voltar para Lojas
        </Button>
        <Command>
          <CommandInput placeholder={`Buscar em ${activeStore.name}...`} />
          <UserList users={usersInStore} onSelectUser={onSelectUser} />
        </Command>
      </div>
    );
  }

  return (
    <Command>
      <CommandInput placeholder="Buscar loja..." />
      <CommandList>
        <CommandEmpty>Nenhuma loja encontrada.</CommandEmpty>
        <CommandGroup heading="Lojas">
          {stores.map((store) => {
            const count = availableUsers.filter(u => u.storeIds?.includes(store.id)).length;
            if (count === 0) return null;
            return (
              <CommandItem
                key={store.id}
                value={store.name}
                onSelect={() => setActiveStore(store)}
                className="flex justify-between cursor-pointer"
              >
                {store.name}
                <span className="text-muted-foreground text-sm">({count})</span>
              </CommandItem>
            );
          })}
        </CommandGroup>
      </CommandList>
    </Command>
  );
}

// --- Componente Principal ---

export function StartChatModal() {
  const { allUsers, user: currentUser, stores } = useAuth();
  const { openChat, isChatOpen } = useChat();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const availableUsers = useMemo(() => {
    // Filtra usuários que não são o usuário atual e que têm permissão de chat
    return allUsers.filter(u => u.id !== currentUser?.id && u.canUseChat);
  }, [allUsers, currentUser]);

  const handleSelectUser = (user: User) => {
    setIsModalOpen(false);
    openChat(user.id, user.fullName);
  };

  if (!currentUser?.canUseChat) return null;

  const isDisabled = availableUsers.length === 0 || isChatOpen;
  const disabledReason = isChatOpen 
    ? "Feche a conversa atual para iniciar uma nova." 
    : "Nenhum usuário disponível para conversar.";

  if (isDisabled) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span tabIndex={0}>
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              disabled
              style={{ pointerEvents: 'none' }}
            >
              <MessageSquarePlus className="w-4 h-4" />
              <span className="hidden md:inline">Iniciar Chat</span>
            </Button>
          </span>
        </TooltipTrigger>
        <TooltipContent>
          <p>{disabledReason}</p>
        </TooltipContent>
      </Tooltip>
    );
  }

  return (
    <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
        >
          <MessageSquarePlus className="w-4 h-4" />
          <span className="hidden md:inline">Iniciar Chat</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px] h-[500px] flex flex-col p-0">
        <DialogHeader className="p-6 pb-0">
          <DialogTitle className="flex items-center gap-2">
            <MessageSquarePlus className="w-5 h-5" />
            Iniciar Nova Conversa
          </DialogTitle>
        </DialogHeader>
        
        <Tabs defaultValue="position" className="flex flex-col flex-1 overflow-hidden">
          <TabsList className="grid w-full grid-cols-2 rounded-none border-b">
            <TabsTrigger value="position" className="gap-2">
              <Users className="w-4 h-4" />
              Por Cargo
            </TabsTrigger>
            <TabsTrigger value="store" className="gap-2">
              <Store className="w-4 h-4" />
              Por Loja
            </TabsTrigger>
          </TabsList>
          
          <div className="flex-1 overflow-hidden p-4">
            <TabsContent value="position" className="mt-0 h-full">
              <ScrollArea className="h-full">
                <SearchByPosition 
                  availableUsers={availableUsers} 
                  onSelectUser={handleSelectUser} 
                />
              </ScrollArea>
            </TabsContent>
            
            <TabsContent value="store" className="mt-0 h-full">
              <ScrollArea className="h-full">
                <SearchByStore 
                  availableUsers={availableUsers} 
                  stores={stores} 
                  onSelectUser={handleSelectUser} 
                />
              </ScrollArea>
            </TabsContent>
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}