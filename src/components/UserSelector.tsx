import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Check, ChevronsUpDown, UserPlus } from "lucide-react";
import { cn, formatPosition } from "@/lib/utils";
import { User } from "@/types/auth";

interface UserSelectorProps {
    users: User[];
    onSelect: (userId: string) => void;
    placeholder?: string;
    className?: string;
}

export function UserSelector({ users, onSelect, placeholder = "Selecionar usuário...", className }: UserSelectorProps) {
    const [open, setOpen] = useState(false);
    const [searchValue, setSearchValue] = useState("");

    const handleSelect = (userId: string) => {
        onSelect(userId);
        setOpen(false);
        setSearchValue("");
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    className={cn("w-full justify-between", className)}
                >
                    <span className="flex items-center gap-2">
                        <UserPlus className="w-4 h-4" />
                        {placeholder}
                    </span>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                <Command>
                    <CommandInput
                        placeholder="Buscar usuário..."
                        value={searchValue}
                        onValueChange={setSearchValue}
                    />
                    <CommandList>
                        <CommandEmpty>Nenhum usuário encontrado.</CommandEmpty>
                        <CommandGroup>
                            {users.map((user) => (
                                <CommandItem
                                    key={user.id}
                                    value={`${user.fullName}-${user.id}`}
                                    keywords={[user.fullName, user.email || ""]}
                                    onSelect={() => handleSelect(user.id)}
                                    className="cursor-pointer data-[selected=true]:bg-primary data-[selected=true]:text-foreground"
                                >
                                    <Check className={cn("mr-2 h-4 w-4 opacity-0")} />
                                    <div className="flex flex-col">
                                        <span>{user.fullName}</span>
                                        <span className="text-xs text-muted-foreground">{formatPosition(user.position)}</span>
                                    </div>
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}