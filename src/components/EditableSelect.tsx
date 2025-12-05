import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { ScrollArea } from "./ui/scroll-area";

interface EditableSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder: string;
  label: string;
  // canAdd e onAdd não são mais usados, mas mantidos para compatibilidade de tipo se necessário
  canAdd: boolean; 
  onAdd: (newValue: string) => void;
}

export function EditableSelect({ value, onChange, options, placeholder, label }: EditableSelectProps) {
  const [open, setOpen] = useState(false);

  const sortedOptions = useMemo(() => {
    // Garante que o valor atual esteja nas opções se não estiver
    if (value && !options.includes(value)) {
        return [value, ...options].sort();
    }
    return options.sort();
  }, [options, value]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between"
        >
          {value ? value : placeholder}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
        <Command>
          <CommandInput placeholder={`Buscar ${label}...`} />
          <CommandList>
            <CommandEmpty>Nenhum {label.toLowerCase()} encontrado.</CommandEmpty>
            <ScrollArea className="max-h-60">
                <CommandGroup>
                {sortedOptions.map((option) => (
                    <CommandItem
                    key={option}
                    value={option}
                    onSelect={() => {
                        onChange(option);
                        setOpen(false);
                    }}
                    >
                    <Check
                        className={cn(
                        "mr-2 h-4 w-4",
                        value === option ? "opacity-100" : "opacity-0"
                        )}
                    />
                    {option}
                    </CommandItem>
                ))}
                </CommandGroup>
            </ScrollArea>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}