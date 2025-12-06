import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Palette, Check, SlidersHorizontal } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { PrimaryColor } from "@/contexts/SettingsContext";
import { cn } from "@/lib/utils";
import { ScrollArea } from "./ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ColorPicker } from "./ColorPicker";

interface ColorStopEditorProps {
  color: PrimaryColor;
  index: number;
  totalStops: number;
  availableColors: PrimaryColor[];
  onColorChange: (newColor: PrimaryColor) => void;
  isActive: boolean;
  onActivate: () => void;
}

export function ColorStopEditor({
  color,
  index,
  totalStops,
  availableColors,
  onColorChange,
  isActive,
  onActivate,
}: ColorStopEditorProps) {
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("palette");

  const position = totalStops > 1 ? (index / (totalStops - 1)) * 100 : 0;

  const handleOpenChange = (open: boolean) => {
    setIsPopoverOpen(open);
    if (open) {
      onActivate(); // Garante que este stop seja o ativo no componente pai
    }
  };

  const handleColorSelect = (newColor: PrimaryColor) => {
    onColorChange(newColor);
  };

  return (
    <Popover open={isPopoverOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <div
          className={cn(
            "absolute top-1/2 -translate-y-1/2 h-4 w-4 rounded-full border-2 transition-all duration-150",
            isActive ? "z-20 ring-2 ring-offset-2 ring-primary scale-110" : "z-10 hover:scale-110",
            "cursor-pointer"
          )}
          style={{
            left: `calc(${position}% - 8px)`,
            borderColor: `hsl(${color.hsl})`,
            backgroundColor: `hsl(${color.hsl})`,
            boxShadow: '0 0 0 2px var(--background)'
          }}
          onClick={() => {
            // Se já estiver ativo, o PopoverTrigger cuida do toggle.
            // Se não estiver ativo, garantimos que ele se torne ativo e abra.
            if (!isActive) {
                onActivate();
            }
          }}
        />
      </PopoverTrigger>

      <PopoverContent className="w-[300px] p-4">
        <h4 className="font-medium mb-3 flex items-center justify-between">
          Editar Cor #{index + 1}
          <span className="ml-2 h-4 w-4 inline-block rounded-full border" style={{ backgroundColor: `hsl(${color.hsl})` }} />
        </h4>
        
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="palette" className="gap-2"><Palette className="w-4 h-4" /> Paleta</TabsTrigger>
            <TabsTrigger value="custom" className="gap-2"><SlidersHorizontal className="w-4 h-4" /> Personalizar</TabsTrigger>
          </TabsList>
          
          <TabsContent value="palette" className="mt-4">
              <h4 className="font-medium mb-2">Escolha uma cor predefinida:</h4>
              <ScrollArea className="h-40">
                  <div className="flex flex-wrap gap-2 pr-4">
                  {availableColors.map(c => (
                      <Button
                      key={c.name}
                      variant="outline"
                      className={cn(
                          "h-10 w-10 p-0 border-2",
                          color.name === c.name && "ring-2 ring-offset-2 ring-primary"
                      )}
                      style={{ backgroundColor: `hsl(${c.hsl})` }}
                      onClick={() => handleColorSelect(c)}
                      title={c.name}
                      >
                      {color.name === c.name && <Check className="h-5 w-5 text-primary-foreground" />}
                      </Button>
                  ))}
                  </div>
              </ScrollArea>
          </TabsContent>
          
          <TabsContent value="custom" className="mt-4">
              <ColorPicker 
                  currentColor={color} 
                  onColorChange={handleColorSelect} 
              />
          </TabsContent>
        </Tabs>
        
        <div className="mt-4 text-xs text-muted-foreground border-t pt-3">
          <p>Cor atual: {color.name}</p>
        </div>
      </PopoverContent>
    </Popover>
  );
}