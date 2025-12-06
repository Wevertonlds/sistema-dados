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

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between text-foreground border-primary/50 hover:bg-primary/5"
          disabled={availableModules.length === 0}
        >
          <Plus className="w-4 h-4 mr-2 text-primary" />
          {availableModules.length > 0 ? "Adicionar Módulo de Acesso" : "Todos os módulos já estão ativos"}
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
                  // AQUI: Forçando o texto a ser foreground e removendo o hover de cor
                  className="text-foreground data-[selected=true]:text-foreground"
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