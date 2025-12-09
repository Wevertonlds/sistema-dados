import { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Palette, Plus, Trash2, SlidersHorizontal } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { PrimaryColor } from "@/contexts/SettingsContext";
import { cn } from "@/lib/utils";
import { toast as sonnerToast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { HslColorPicker } from "./HslColorPicker";

interface GradientSelectorProps {
  label: string;
  colors: PrimaryColor[];
  availableColors: PrimaryColor[];
  onGradientChange: (colors: PrimaryColor[]) => void;
}

// Função auxiliar para gerar a string CSS do gradiente com paradas calculadas
const generateCssGradient = (colors: PrimaryColor[]): string => {
  if (colors.length === 0) return 'none';
  if (colors.length === 1) return `hsl(${colors[0].hsl})`;

  // Calcular as posições percentuais para cada cor
  const positions = colors.map((_, index) => (index / (colors.length - 1)) * 100);
  
  const colorStops = colors.map((color, index) => 
    `hsl(${color.hsl}) ${positions[index]}%`
  ).join(', ');

  return `linear-gradient(to right, ${colorStops})`;
};

export function GradientSelector({ 
  label, 
  colors, 
  availableColors, 
  onGradientChange 
}: GradientSelectorProps) {
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [activeColorIndex, setActiveColorIndex] = useState(0);
  const [activeTab, setActiveTab] = useState("palette"); // 'palette' ou 'custom'
  const gradientBarRef = useRef<HTMLDivElement>(null);

  const currentGradientStyle = {
    backgroundImage: generateCssGradient(colors),
  };

  const activeColor = colors[activeColorIndex];
  const maxColors = 5;

  // Função para adicionar uma nova cor no ponto clicado
  const handleAddColorAtPosition = (e: React.MouseEvent) => {
    if (colors.length >= maxColors) {
      sonnerToast.error(`Limite de ${maxColors} cores atingido.`);
      return;
    }

    if (!gradientBarRef.current) return;
    
    const rect = gradientBarRef.current.getBoundingClientRect();
    const position = (e.clientX - rect.left) / rect.width;
    
    // Encontrar a posição de inserção correta
    const insertIndex = Math.min(
      Math.max(1, Math.round(position * (colors.length - 1))),
      colors.length - 1
    );
    
    // Criar nova cor baseada na interpolação
    const newColor = { ...availableColors[0] }; // Usar cor padrão
    const newColors = [...colors];
    newColors.splice(insertIndex, 0, newColor);
    
    onGradientChange(newColors);
    setActiveColorIndex(insertIndex);
    setIsPopoverOpen(true);
  };

  const handleColorChange = (newColor: PrimaryColor) => {
    const newColors = [...colors];
    newColors[activeColorIndex] = newColor;
    onGradientChange(newColors);
  };

  const handleRemoveColor = () => {
    if (colors.length <= 2) {
      sonnerToast.error("O gradiente deve ter pelo menos 2 cores.");
      return;
    }
    
    const newColors = colors.filter((_, index) => index !== activeColorIndex);
    onGradientChange(newColors);
    
    // Ajusta o índice ativo para o mais próximo
    const newActiveIndex = Math.min(activeColorIndex, newColors.length - 1);
    setActiveColorIndex(newActiveIndex);
  };

  // Função para mover um marcador
  const moveMarker = useCallback((index: number, newPosition: number) => {
    // Limitar a posição entre 0 e 1
    const clampedPosition = Math.max(0, Math.min(1, newPosition));
    
    // Atualizar a posição do marcador
    const newColors = [...colors];
    const movedColor = newColors.splice(index, 1)[0];
    newColors.splice(index, 0, movedColor);
    
    onGradientChange(newColors);
  }, [colors, onGradientChange]);

  return (
    <div className="space-y-2">
      <Label className="flex items-center gap-2">
        <Palette className="w-4 h-4" /> {label}
      </Label>
      
      {/* Barra de Gradiente com Marcadores */}
      <div className="relative">
        {/* Barra de Gradiente */}
        <div 
          ref={gradientBarRef}
          className="h-10 w-full rounded-md border overflow-hidden relative cursor-pointer transition-shadow hover:shadow-md"
          style={currentGradientStyle}
          onClick={handleAddColorAtPosition}
        >
          {/* Marcadores de Cor */}
          {colors.map((color, index) => (
            <Marker
              key={index}
              index={index}
              color={color}
              totalColors={colors.length}
              isActive={activeColorIndex === index}
              onClick={() => {
                setActiveColorIndex(index);
                setIsPopoverOpen(true);
              }}
              onMove={moveMarker}
            />
          ))}
        </div>
        
        {/* Indicador de Clique para Adicionar */}
        <div className="text-xs text-muted-foreground mt-1 text-center">
          Clique na barra para adicionar uma nova cor
        </div>
      </div>

      {/* Exibição das cores selecionadas e botões de controle */}
      <div className="flex justify-between items-center text-xs text-muted-foreground pt-1">
        <div className="flex items-center gap-2">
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
        <span>{colors.length} cores (Máx: {maxColors})</span>
      </div>

      {/* Popover de Edição de Cor */}
      <ColorEditorPopover
        isOpen={isPopoverOpen}
        onOpenChange={setIsPopoverOpen}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        activeColor={activeColor}
        availableColors={availableColors}
        onColorChange={handleColorChange}
        colorIndex={activeColorIndex}
        totalColors={colors.length}
      />
    </div>
  );
}

// Componente para o marcador arrastável
interface MarkerProps {
  index: number;
  color: PrimaryColor;
  totalColors: number;
  isActive: boolean;
  onClick: () => void;
  onMove: (index: number, position: number) => void;
}

function Marker({ index, color, totalColors, isActive, onClick, onMove }: MarkerProps) {
  const markerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const startPos = useRef(0);
  const startLeft = useRef(0);

  const handleMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsDragging(true);
    startPos.current = e.clientX;
    if (markerRef.current) {
      startLeft.current = markerRef.current.offsetLeft;
    }
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging || !markerRef.current) return;
      
      const deltaX = e.clientX - startPos.current;
      const containerWidth = markerRef.current.parentElement?.clientWidth || 1;
      const newPosition = (startLeft.current + deltaX) / containerWidth;
      
      onMove(index, newPosition);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, index, onMove]);

  // Calcular posição percentual
  const positionPercent = (index / (totalColors - 1)) * 100;

  return (
    <div
      ref={markerRef}
      className={cn(
        "absolute top-1/2 -translate-y-1/2 h-6 w-3 rounded-sm border-2 transition-all duration-150 cursor-move",
        isActive ? "z-20 ring-2 ring-offset-2 ring-primary scale-110" : "z-10 hover:scale-110",
        "before:absolute before:top-1/2 before:left-1/2 before:w-1 before:h-8 before:bg-white before:rounded-full before:-translate-x-1/2 before:-translate-y-1/2"
      )}
      style={{ 
        left: `${positionPercent}%`,
        borderColor: `hsl(${color.hsl})`,
        backgroundColor: `hsl(${color.hsl})`,
        boxShadow: '0 0 0 2px rgba(255, 255, 255, 0.8)'
      }}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onMouseDown={handleMouseDown}
    />
  );
}

// Componente para o popover de edição de cor
interface ColorEditorPopoverProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  activeTab: string;
  onTabChange: (tab: string) => void;
  activeColor: PrimaryColor;
  availableColors: PrimaryColor[];
  onColorChange: (newColor: PrimaryColor) => void;
  colorIndex: number;
  totalColors: number;
}

function ColorEditorPopover({
  isOpen,
  onOpenChange,
  activeTab,
  onTabChange,
  activeColor,
  availableColors,
  onColorChange,
  colorIndex,
  totalColors
}: ColorEditorPopoverProps) {
  return (
    <Popover open={isOpen} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        {/* Gatilho invisível para controlar o Popover */}
        <Button variant="ghost" className="hidden" />
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-4">
        <h4 className="font-medium mb-3 flex items-center justify-between">
          Editar Cor #{colorIndex + 1}
          <span 
            className="ml-2 h-4 w-4 inline-block rounded-full border" 
            style={{ backgroundColor: `hsl(${activeColor.hsl})` }} 
          />
        </h4>
        
        <Tabs value={activeTab} onValueChange={onTabChange} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="palette" className="gap-2">
              <Palette className="w-4 h-4" /> Paleta
            </TabsTrigger>
            <TabsTrigger value="custom" className="gap-2">
              <SlidersHorizontal className="w-4 h-4" /> Personalizar
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="palette" className="mt-4">
            <h4 className="font-medium mb-2">Escolha uma cor predefinida:</h4>
            <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
              {availableColors.map(color => (
                <Button
                  key={color.name}
                  variant="outline"
                  className={cn(
                    "h-10 w-10 p-0 border-2",
                    activeColor.name === color.name && "ring-2 ring-offset-2 ring-primary"
                  )}
                  style={{ backgroundColor: `hsl(${color.hsl})` }}
                  onClick={() => onColorChange(color)}
                  title={color.name}
                >
                  {activeColor.name === color.name && (
                    <div className="h-5 w-5 text-primary-foreground">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                        <path d="M5 12l5 5L20 7" />
                      </svg>
                    </div>
                  )}
                </Button>
              ))}
            </div>
          </TabsContent>
          
          <TabsContent value="custom" className="mt-4">
            <HslColorPicker 
              currentColor={activeColor} 
              onColorChange={onColorChange} 
            />
          </TabsContent>
        </Tabs>
        
        <div className="mt-4 text-xs text-muted-foreground border-t pt-3">
          <p>Cor atual: {activeColor.name}</p>
          <p className="mt-1">
            {colorIndex === 0 && "Esta é a cor de Início."}
            {colorIndex === totalColors - 1 && "Esta é a cor de Fim."}
            {colorIndex > 0 && colorIndex < totalColors - 1 && "Esta é uma parada intermediária."}
          </p>
        </div>
      </PopoverContent>
    </Popover>
  );
}