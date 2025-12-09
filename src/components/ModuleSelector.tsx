import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Check, ChevronsUpDown, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { MODULES, ModuleKey } from "@/lib/hierarchy";

interface ModuleSelectorProps {
    approvedModuleKeys: ModuleKey[];
    onSelect: (moduleKey: ModuleKey) => void;
    className?: string;
}

export function ModuleSelector({ approvedModuleKeys, onSelect, className }: ModuleSelectorProps) {
    const [open, setOpen] = useState(false);
    const [searchValue, setSearchValue] = useState("");

    const availableModules = useMemo(() => {
        return Object.values(MODULES).filter(module => !approvedModuleKeys.includes(module.key));
    }, [approvedModuleKeys]);

    const handleSelect = (moduleKey: ModuleKey) => {
        onSelect(moduleKey);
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
                    className={cn(
                        "w-full justify-between gap-2 text-success border-success/50 hover:bg-success/5",
                        availableModules.length === 0 && "opacity-50 cursor-not-allowed",
                        className
                    )}
                    disabled={availableModules.length === 0}
                >
                    <div className="flex items-center gap-2">
                        <Plus className="w-4 h-4" />
                        {availableModules.length > 0 ? "Adicionar Módulo" : "Todos os módulos adicionados"}
                    </div>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                <Command>
                    <CommandInput
                        placeholder="Buscar módulo..."
                        value={searchValue}
                        onValueChange={setSearchValue}
                    />
                    <CommandList>
                        <CommandEmpty>Nenhum módulo disponível.</CommandEmpty>
                        <CommandGroup>
                            {availableModules.map((module) => (
                                <CommandItem
                                    key={module.key}
                                    value={`${module.name}-${module.key}`}
                                    keywords={[module.name, module.description || ""]}
                                    onSelect={() => handleSelect(module.key)}
                                    className="cursor-pointer data-[selected=true]:bg-primary data-[selected=true]:text-foreground"
                                >
                                    <Check className={cn("mr-2 h-4 w-4 opacity-0")} />
                                    <div className="flex flex-col">
                                        <span>{module.name}</span>
                                        <span className="text-xs text-muted-foreground line-clamp-1">{module.description}</span>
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