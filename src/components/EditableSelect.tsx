import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Check, ChevronsUpDown, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

interface EditableSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder: string;
  label: string;
  canAdd: boolean;
  onAdd: (newValue: string) => void;
}

export function EditableSelect({ value, onChange, options, placeholder, label, canAdd, onAdd }: EditableSelectProps) {
  const [open, setOpen] = useState(false);
  const [newInput, setNewInput] = useState("");

  const filteredOptions = useMemo(() => {
    const lowerCaseValue = value.toLowerCase();
    // Garante que o valor atual esteja nas opções se não estiver
    if (value && !options.includes(value)) {
        return [value, ...options].sort();
    }
    return options.sort();
  }, [options, value]);

  const handleAdd = () => {
    if (newInput.trim() && !options.includes(newInput.trim())) {
      onAdd(newInput.trim());
      onChange(newInput.trim());
      setNewInput("");
      setOpen(false);
    } else if (options.includes(newInput.trim())) {
        toast.warning(`${label} já existe.`);
    }
  };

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
            <CommandGroup>
              {filteredOptions.map((option) => (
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
            {canAdd && (
                <CommandGroup heading={`Adicionar Novo ${label}`}>
                    <div className="flex p-2 gap-2">
                        <Input 
                            placeholder={`Novo ${label}...`} 
                            value={newInput} 
                            onChange={(e) => setNewInput(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleAdd();
                                }
                            }}
                        />
                        <Button type="button" size="icon" onClick={handleAdd} disabled={!newInput.trim()}>
                            <Plus className="w-4 h-4" />
                        </Button>
                    </div>
                </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}