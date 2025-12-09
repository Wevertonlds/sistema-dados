import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Plus, Check, ChevronsUpDown } from "lucide-react";
import { MODULES, ModuleKey } from "@/lib/hierarchy";
import { cn } from "@/lib/utils";

interface ModuleAdderProps {
  approvedModuleKeys: ModuleKey[];
  onModuleAdd: (moduleKey: ModuleKey) => void;
}

export function ModuleAdder({ approvedModuleKeys, onModuleAdd }: ModuleAdderProps) {
  const [open, setOpen] = useState(false);

  const availableModules = useMemo(() => {
    const approvedSet = new Set(approvedModuleKeys);
    return Object.values(MODULES).filter(module => !approvedSet.has(module.key));
  }, [approvedModuleKeys]);

  const handleSelect = (moduleKey: ModuleKey) => {
    onModuleAdd(moduleKey);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between gap-2 text-success border-success/50 hover:bg-success/5"
          disabled={availableModules.length === 0}
        >
          <Plus className="w-4 h-4" />
          {availableModules.length > 0 ? "Adicionar Módulo" : "Todos os módulos adicionados"}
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
                  value={`${module.name}-${module.key}`}
                  keywords={[module.name, module.description || ""]}
                  onSelect={() => handleSelect(module.key)}
                  className="data-[selected=true]:bg-primary data-[selected=true]:text-foreground"
                >
                  <Check className={cn("mr-2 h-4 w-4 opacity-0")} />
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