import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Check, ChevronsUpDown, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { MODULES, ModuleKey } from "@/lib/hierarchy";

interface ModuleAdderProps {
  approvedModuleKeys: ModuleKey[];
  onModuleAdd: (moduleKey: ModuleKey) => void;
}

export function ModuleAdder({ approvedModuleKeys, onModuleAdd }: ModuleAdderProps) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");

  const availableModules = useMemo(() => {
    const approvedSet = new Set(approvedModuleKeys);
    return Object.values(MODULES).filter(module => !approvedSet.has(module.key));
  }, [approvedModuleKeys]);

  const handleSelect = (moduleKey: ModuleKey) => {
    onModuleAdd(moduleKey);
    setValue("");
    setOpen(false);
  };
  
  const isDisabled = availableModules.length === 0;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          // Removendo estilos que podem causar o visual 'desativado' e garantindo que o texto seja visível
          className={cn(
            "w-full justify-between text-foreground border-primary/50 hover:bg-primary/5 focus:ring-1 focus:ring-primary focus:ring-offset-0",
            isDisabled && "opacity-70 cursor-not-allowed hover:bg-background" // Estilo de desativado se realmente não houver módulos
          )}
          disabled={isDisabled}
        >
          <Plus className={cn("w-4 h-4 mr-2", isDisabled ? "text-muted-foreground" : "text-primary")} />
          {isDisabled ? "Todos os módulos já estão ativos" : "Adicionar Módulo de Acesso"}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
        <Command>
          <CommandInput placeholder="Buscar módulo..." />
          <CommandList>
            <CommandEmpty>Nenhum módulo disponível.</CommandEmpty>
            <CommandGroup>
              {availableModules.map((module) => (
                <CommandItem
                  key={module.key}
                  value={module.name}
                  onSelect={() => handleSelect(module.key)}
                  // AQUI: Sobrescrevendo o estilo de seleção
                  className="data-[selected=true]:bg-primary data-[selected=true]:text-foreground"
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      value === module.key ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {module.name}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}