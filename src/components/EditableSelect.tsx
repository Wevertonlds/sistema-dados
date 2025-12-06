import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Check, ChevronsUpDown, PlusCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { ScrollArea } from "./ui/scroll-area";

interface EditableSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder: string;
  label: string;
  onAdd: (newValue: string) => void;
}

export function EditableSelect({ value, onChange, options, placeholder, label, onAdd }: EditableSelectProps) {
  const [open, setOpen] = useState(false);
  const [inputValue, setInputValue] = useState("");

  const sortedOptions = useMemo(() => {
    return [...options].sort();
  }, [options]);

  const showCreateOption = inputValue && !sortedOptions.some(opt => opt.toLowerCase() === inputValue.toLowerCase());

  const handleSelect = (option: string) => {
    onChange(option);
    setInputValue("");
    setOpen(false);
  };

  const handleCreate = () => {
    onAdd(inputValue);
    onChange(inputValue);
    setInputValue("");
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          // Garantindo que o botão não tenha fundo colorido, apenas borda primária no foco
          className="w-full justify-between bg-background focus:ring-1 focus:ring-primary focus:ring-offset-0"
        >
          {value ? value.replace(/_/g, ' ') : placeholder}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
        <Command>
          <CommandInput 
            placeholder={`Buscar ou criar ${label.toLowerCase()}...`} 
            value={inputValue}
            onValueChange={setInputValue}
          />
          <CommandList>
            <CommandEmpty>
              {showCreateOption ? `Nenhum ${label.toLowerCase()} encontrado.` : `Nenhum ${label.toLowerCase()} encontrado.`}
            </CommandEmpty>
            <ScrollArea className="max-h-60">
                <CommandGroup>
                  {sortedOptions.map((option) => (
                      <CommandItem
                        key={option}
                        value={option}
                        onSelect={() => handleSelect(option)}
                        // AQUI: Sobrescrevendo o estilo de seleção
                        className="data-[selected=true]:bg-primary data-[selected=true]:text-foreground"
                      >
                        <Check
                          className={cn(
                            "mr-2 h-4 w-4",
                            value === option ? "opacity-100" : "opacity-0"
                          )}
                        />
                        {option.replace(/_/g, ' ')}
                      </CommandItem>
                  ))}
                  {showCreateOption && (
                    <CommandItem
                      onSelect={handleCreate}
                      className="text-primary cursor-pointer data-[selected=true]:bg-primary data-[selected=true]:text-foreground"
                    >
                      <PlusCircle className="mr-2 h-4 w-4" />
                      Criar "{inputValue}"
                    </CommandItem>
                  )}
                </CommandGroup>
            </ScrollArea>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}