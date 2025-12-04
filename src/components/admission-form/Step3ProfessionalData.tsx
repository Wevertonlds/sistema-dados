import { useState } from "react";
import { Control } from "react-hook-form";
import { useAuth } from "@/contexts/AuthContext";
import { FormField, FormControl, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { CalendarIcon, ChevronsUpDown, Check } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale"; // Importando ptBR
import { cn } from "@/lib/utils";
import { POSITIONS } from "@/lib/hierarchy";

interface Step3ProfessionalDataProps {
  control: Control<any>;
  setValue: (name: string, value: any) => void;
  getValues: (name: string) => any;
}

export function Step3ProfessionalData({ control, setValue, getValues }: Step3ProfessionalDataProps) {
  const { stores } = useAuth();
  const [openStoreSelector, setOpenStoreSelector] = useState(false);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <FormField
        control={control}
        name="position"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Cargo</FormLabel>
            <Select onValueChange={field.onChange} defaultValue={field.value}>
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o cargo..." />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {POSITIONS.map(pos => (
                  <SelectItem key={pos} value={pos}>{pos}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="department"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Área / Departamento</FormLabel>
            <FormControl>
              <Input placeholder="Comercial, TI, etc." {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="hireDate"
        render={({ field }) => (
          <FormItem className="flex flex-col">
            <FormLabel>Data de Admissão</FormLabel>
            <Popover>
              <PopoverTrigger asChild>
                <FormControl>
                  <Button
                    variant={"outline"}
                    className={cn("w-full pl-3 text-left font-normal", !field.value && "text-muted-foreground")}
                  >
                    {field.value ? format(new Date(field.value), "dd/MM/yyyy") : <span>Escolha uma data</span>}
                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                  </Button>
                </FormControl>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={field.value ? new Date(field.value) : undefined}
                  onSelect={(date) => field.onChange(date?.toISOString())}
                  initialFocus
                  locale={ptBR} // Adicionando localização em português
                />
              </PopoverContent>
            </Popover>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="salary"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Salário (R$)</FormLabel>
            <FormControl>
              <Input type="number" placeholder="2500.00" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="workload"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Carga Horária Semanal</FormLabel>
            <FormControl>
              <Input placeholder="44 horas" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="storeIds"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Loja(s) de Atuação</FormLabel>
            <Popover open={openStoreSelector} onOpenChange={setOpenStoreSelector}>
              <PopoverTrigger asChild>
                <FormControl>
                  <Button variant="outline" role="combobox" className="w-full justify-between h-auto">
                    <div className="flex gap-1 flex-wrap">
                      {field.value?.length > 0
                        ? field.value.map((storeId: string) => (
                            <Badge variant="secondary" key={storeId}>
                              {stores.find(s => s.id === storeId)?.name}
                            </Badge>
                          ))
                        : "Selecione a(s) loja(s)"}
                    </div>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </FormControl>
              </PopoverTrigger>
              <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                <Command>
                  <CommandInput placeholder="Buscar loja..." />
                  <CommandList>
                    <CommandEmpty>Nenhuma loja encontrada.</CommandEmpty>
                    <CommandGroup>
                      {stores.map((store) => (
                        <CommandItem
                          key={store.id}
                          onSelect={() => {
                            const currentIds = getValues("storeIds") || [];
                            const newIds = currentIds.includes(store.id)
                              ? currentIds.filter((id: string) => id !== store.id)
                              : [...currentIds, store.id];
                            setValue("storeIds", newIds);
                          }}
                        >
                          <Check className={cn("mr-2 h-4 w-4", field.value?.includes(store.id) ? "opacity-100" : "opacity-0")} />
                          {store.name}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}