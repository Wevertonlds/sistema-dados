import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Palette, Check, Plus, Trash2, SlidersHorizontal, RotateCw } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { PrimaryColor } from "@/contexts/SettingsContext";
import { cn } from "@/lib/utils";
import { ScrollArea } from "./ui/scroll-area";
import { toast as sonnerToast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ColorPicker } from "./ColorPicker";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export type GradientType = 'linear' | 'radial';

interface GradientSelectorProps {
  label: string;
  colors: PrimaryColor[];
  availableColors: PrimaryColor[];
  onGradientChange: (colors: PrimaryColor[]) => void;
  gradientType: GradientType;
  onGradientTypeChange: (type: GradientType) => void;
  cssVariable: string; // Variável CSS para pré-visualização
}

// Função auxiliar para gerar a string CSS do gradiente com paradas uniformes
const generateCssGradient = (colors: PrimaryColor[], type: GradientType): string => {
    if (colors.length === 0) return 'none';
    if (colors.length === 1) return `hsl(${colors[0].hsl})`;

    const step = 100 / (colors.length - 1);
    const colorStops = colors.map((color, index) => 
        `hsl(${color.hsl}) ${Math.round(index * step)}%`
    ).join(', ');

    if (type === 'radial') {
        return `radial-gradient(circle, ${colorStops})`;
    }
    return `linear-gradient(to right, ${colorStops})`;
};

export function GradientSelector({
  label,
  colors,
  availableColors,
  onGradientChange,
  gradientType,
  onGradientTypeChange,
  cssVariable,
}: GradientSelectorProps) {
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [activeColorIndex, setActiveColorIndex] = useState(0); 
  const [activeTab, setActiveTab] = useState("palette");
  const maxColors = 4;

  const currentGradientStyle = useMemo(() => ({
    backgroundImage: generateCssGradient(colors, 'linear'), // Sempre linear para a barra de visualização
  }), [colors]);
  
  const previewGradientStyle = useMemo(() => ({
    backgroundImage: generateCssGradient(colors, gradientType),
  }), [colors, gradientType]);

  const activeColor = colors[activeColorIndex];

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
    setActiveTab("palette");
    
    // Se já estiver aberto, forçamos um ciclo de fechamento/abertura para garantir a atualização do conteúdo
    if (isPopoverOpen) {
        setIsPopoverOpen(false);
        // Usamos setTimeout para garantir que o estado de fechamento seja processado antes de reabrir
        setTimeout(() => setIsPopoverOpen(true), 10); 
    } else {
        setIsPopoverOpen(true);
    }
  };
  
  const handleReset = () => {
      // Simplesmente reseta para o padrão de 2 cores (Azul e Roxo)
      const defaultColors = [
        availableColors.find(c => c.name === "Azul (Padrão)") || availableColors[0],
        availableColors.find(c => c.name === "Roxo") || availableColors[4],
      ];
      onGradientChange(defaultColors);
      onGradientTypeChange('linear');
      sonnerToast.info("Gradiente resetado para o padrão.");
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label className="flex items-center gap-2"><Palette className="w-4 h-4" /> {label}</Label>
        <Button variant="ghost" size="sm" onClick={handleReset} className="text-xs text-muted-foreground gap-1">
            <RotateCw className="w-3 h-3" /> Resetar
        </Button>
      </div>
      
      {/* Pré-visualização do Gradiente Aplicado */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">Pré-visualização ({gradientType === 'linear' ? 'Linear' : 'Radial'})</Label>
        <div 
            className="h-16 w-full rounded-md border shadow-inner" 
            style={previewGradientStyle}
        />
      </div>
      
      {/* Configuração do Tipo de Gradiente */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">Tipo de Gradiente</Label>
        <Select value={gradientType} onValueChange={(v) => onGradientTypeChange(v as GradientType)}>
            <SelectTrigger className="w-full">
                <SelectValue placeholder="Selecione o tipo" />
            </SelectTrigger>
            <SelectContent>
                <SelectItem value="linear">Linear</SelectItem>
                <SelectItem value="radial">Radial</SelectItem>
            </SelectContent>
        </Select>
      </div>

      {/* Visualização do Gradiente (Barra Interativa) */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">Paradas de Cor ({colors.length}/{maxColors})</Label>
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
                          boxShadow: '0 0 0 2px var(--background)' // Usa a cor de fundo do sistema
                      }}
                      onClick={() => handleStopClick(index)}
                  />
              );
          })}
        </div>
      </div>
      
      {/* Botões de Controle */}
      <div className="flex justify-between items-center text-xs text-muted-foreground pt-1">
        <div className="flex items-center gap-2">
            <Button 
                variant="outline" 
                size="sm" 
                className="gap-2 text-success"
                onClick={handleAddColor}
                disabled={colors.length >= maxColors}
            >
                <Plus className="w-4 h-4" /> Adicionar Cor
            </Button>
            <Button 
                variant="outline" 
                size="sm" 
                className="gap-2 text-destructive"
                onClick={handleRemoveColor}
                disabled={colors.length <= 2 || colors.length === 0}
            >
                <Trash2 className="w-4 h-4" /> Remover Cor
            </Button>
        </div>
      </div>

      {/* Popover de Edição de Cor */}
      <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
        <PopoverTrigger asChild>
            {/* Gatilho invisível para controlar o Popover */}
            <Button variant="ghost" className="hidden" />
        </PopoverTrigger>
        
        <PopoverContent className="w-[300px] p-4">
          <h4 className="font-medium mb-3 flex items-center justify-between">
            Editar Cor #{activeColorIndex + 1}
            <span className="ml-2 h-4 w-4 inline-block rounded-full border" style={{ backgroundColor: `hsl(${activeColor?.hsl})` }} />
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
                            activeColor?.name === color.name && "ring-2 ring-offset-2 ring-primary"
                        )}
                        style={{ backgroundColor: `hsl(${color.hsl})` }}
                        onClick={() => handleColorChange(color)}
                        title={color.name}
                        >
                        {activeColor?.name === color.name && <Check className="h-5 w-5 text-primary-foreground" />}
                        </Button>
                    ))}
                    </div>
                </ScrollArea>
            </TabsContent>
            
            <TabsContent value="custom" className="mt-4">
                {activeColor && (
                    <ColorPicker 
                        currentColor={activeColor} 
                        onColorChange={handleColorChange} 
                    />
                )}
            </TabsContent>
          </Tabs>
          
          <div className="mt-4 text-xs text-muted-foreground border-t pt-3">
            <p>Cor atual: {activeColor?.name}</p>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}