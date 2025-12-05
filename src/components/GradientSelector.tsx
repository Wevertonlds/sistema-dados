import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Palette, Check, Plus, Trash2, SlidersHorizontal } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { PrimaryColor } from "@/contexts/SettingsContext";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "./ui/scroll-area";
import { toast as sonnerToast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { HslColorPicker } from "./HslColorPicker";

interface GradientSelectorProps {
  label: string;
  colors: PrimaryColor[];
  availableColors: PrimaryColor[];
  onGradientChange: (colors: PrimaryColor[]) => void;
}

// Função auxiliar para gerar a string CSS do gradiente com paradas uniformes
const generateCssGradient = (colors: PrimaryColor[]): string => {
    if (colors.length === 0) return 'none';
    if (colors.length === 1) return `hsl(${colors[0].hsl})`;

    const step = 100 / (colors.length - 1);
    const colorStops = colors.map((color, index) => 
        `hsl(${color.hsl}) ${Math.round(index * step)}%`
    ).join(', ');

    return `linear-gradient(to right, ${colorStops})`;
};

export function GradientSelector({
  label,
  colors,
  availableColors,
  onGradientChange,
}: GradientSelectorProps) {
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [activeColorIndex, setActiveColorIndex] = useState(0); 
  const [activeTab, setActiveTab] = useState("palette"); // 'palette' ou 'custom'

  const currentGradientStyle = useMemo(() => ({
    backgroundImage: generateCssGradient(colors),
  }), [colors]);

  const activeColor = colors[activeColorIndex];
  const maxColors = 5;

  const handleColorChange = (newColor: PrimaryColor) => {
    const newColors = [...colors];
    newColors[activeColorIndex] = newColor;
    onGradientChange(newColors);
  };
  
  const handleAddColor = () => {
    if (colors.length >= maxColors) {
        sonnerToast.error(`Limite de ${maxColors} cores atingido.`);
        return;
    }
    // Adiciona uma nova cor no final (usando a cor primária como padrão)
    const defaultNewColor = availableColors.find(c => c.name === "Azul (Padrão)") || availableColors[0];
    const newColors = [...colors, defaultNewColor];
    onGradientChange(newColors);
    setActiveColorIndex(newColors.length - 1);
  };

  const handleRemoveColor = () => {
    if (colors.length <= 2) {
        sonnerToast.error("O gradiente deve ter pelo menos 2 cores.");
        return;
    }
    
    const newColors = colors.filter((_, index) => index !== activeColorIndex);
    onGradientChange(newColors);
    
    // Ajusta o índice ativo para o mais próximo
    setActiveColorIndex(Math.min(activeColorIndex, newColors.length - 1));
  };

  const handleStopClick = (index: number) => {
    setActiveColorIndex(index);
    setActiveTab("palette"); // Volta para a paleta ao abrir
    setIsPopoverOpen(true);
  };

  return (
    <div className="space-y-2">
      <Label className="flex items-center gap-2"><Palette className="w-4 h-4" /> {label}</Label>
      
      {/* Visualização do Gradiente (Barra Interativa) */}
      <div 
        className="h-10 w-full rounded-md border overflow-hidden relative cursor-pointer transition-shadow hover:shadow-md" 
        style={currentGradientStyle}
      >
        {/* Indicadores de Parada de Cor */}
        {colors.map((color, index) => {
            const position = (index / (colors.length - 1)) * 100;
            
            return (
                <div 
                    key={index}
                    className={cn(
                        "absolute top-1/2 -translate-y-1/2 h-4 w-4 rounded-full border-2 transition-all duration-150",
                        activeColorIndex === index ? "z-20 ring-2 ring-offset-2 ring-primary scale-110" : "z-10 hover:scale-110",
                        "cursor-pointer"
                    )}
                    style={{ 
                        left: `calc(${position}% - 8px)`, // 8px é metade da largura do círculo
                        borderColor: `hsl(${color.hsl})`,
                        backgroundColor: `hsl(${color.hsl})`,
                        boxShadow: '0 0 0 2px rgba(255, 255, 255, 0.8)'
                    }}
                    onClick={() => handleStopClick(index)}
                />
            );
        })}
      </div>
      
      {/* Exibição das cores selecionadas e botões de controle */}
      <div className="flex justify-between items-center text-xs text-muted-foreground pt-1">
        <div className="flex items-center gap-2">
            <Button 
                variant="outline" 
                size="icon" 
                className="h-7 w-7 text-success"
                onClick={handleAddColor}
                disabled={colors.length >= maxColors}
            >
                <Plus className="w-4 h-4" />
            </Button>
            <Button 
                variant="outline" 
                size="icon" 
                className="h-7 w-7 text-destructive"
                onClick={handleRemoveColor}
                disabled={colors.length <= 2}
            >
                <Trash2 className="w-4 h-4" />
            </Button>
        </div>
        <span>{colors.length} cores ativas (Máx: {maxColors})</span>
      </div>

      {/* Popover de Edição de Cor */}
      <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
        <PopoverTrigger asChild>
            {/* Gatilho invisível para controlar o Popover */}
            <Button variant="ghost" className="hidden" />
        </PopoverTrigger>
        
        <PopoverContent className="w-[300px] p-4">
          <h4 className="font-medium mb-3 flex items-center justify-between">
            Editar Parada de Cor #{activeColorIndex + 1}
            <span className="ml-2 h-4 w-4 inline-block rounded-full border" style={{ backgroundColor: `hsl(${activeColor.hsl})` }} />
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
                    {availableColors.map(color => (
                        <Button
                        key={color.name}
                        variant="outline"
                        className={cn(
                            "h-10 w-10 p-0 border-2",
                            activeColor.name === color.name && "ring-2 ring-offset-2 ring-primary"
                        )}
                        style={{ backgroundColor: `hsl(${color.hsl})` }}
                        onClick={() => handleColorChange(color)}
                        title={color.name}
                        >
                        {activeColor.name === color.name && <Check className="h-5 w-5 text-primary-foreground" />}
                        </Button>
                    ))}
                    </div>
                </ScrollArea>
            </TabsContent>
            
            <TabsContent value="custom" className="mt-4">
                <HslColorPicker 
                    currentColor={activeColor} 
                    onColorChange={handleColorChange} 
                />
            </TabsContent>
          </Tabs>
          
          <div className="mt-4 text-xs text-muted-foreground border-t pt-3">
            <p>Cor atual: {activeColor.name}</p>
            <p className="mt-1">
                {activeColorIndex === 0 && "Esta é a cor de Início."}
                {activeColorIndex === colors.length - 1 && "Esta é a cor de Fim."}
                {activeColorIndex > 0 && activeColorIndex < colors.length - 1 && "Esta é uma parada intermediária."}
            </p>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}