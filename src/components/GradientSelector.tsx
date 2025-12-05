import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Palette, Check, ChevronDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { PrimaryColor } from "@/contexts/SettingsContext";
import { cn } from "@/lib/utils";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";

interface GradientSelectorProps {
  label: string;
  startColor: PrimaryColor;
  endColor: PrimaryColor;
  availableColors: PrimaryColor[];
  onGradientChange: (startColor: PrimaryColor, endColor: PrimaryColor) => void;
}

export function GradientSelector({
  label,
  startColor,
  endColor,
  availableColors,
  onGradientChange,
}: GradientSelectorProps) {
  const [activeSelector, setActiveSelector] = useState<'start' | 'end'>('start');
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);

  const handleColorSelect = (color: PrimaryColor) => {
    if (activeSelector === 'start') {
      onGradientChange(color, endColor);
    } else {
      onGradientChange(startColor, color);
    }
  };

  const currentGradientStyle = useMemo(() => ({
    backgroundImage: `linear-gradient(to right, hsl(${startColor.hsl}), hsl(${endColor.hsl}))`,
  }), [startColor, endColor]);

  const currentSelectedColor = activeSelector === 'start' ? startColor : endColor;

  return (
    <div className="space-y-2">
      <Label className="flex items-center gap-2"><Palette className="w-4 h-4" /> {label}</Label>
      
      {/* Visualização do Gradiente (Gatilho do Popover) */}
      <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
        <PopoverTrigger asChild>
          <div 
            className="h-10 w-full rounded-md border overflow-hidden cursor-pointer transition-shadow hover:shadow-md" 
            style={currentGradientStyle}
          >
            {/* Indicadores de cor de início e fim */}
            <div className="flex h-full text-white/80 text-sm font-medium">
                <div className="flex-1 flex items-center justify-start pl-3">
                    Início
                </div>
                <div className="flex-1 flex items-center justify-end pr-3">
                    Fim
                </div>
            </div>
          </div>
        </PopoverTrigger>
        
        <PopoverContent className="w-[280px] p-4">
          <h4 className="font-medium mb-3">Configurar Gradiente</h4>
          
          {/* Seletor de Ponto (Início/Fim) */}
          <RadioGroup 
            value={activeSelector} 
            onValueChange={(value: 'start' | 'end') => setActiveSelector(value)}
            className="grid grid-cols-2 gap-4"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="start" id="start-color" />
              <Label htmlFor="start-color">Cor de Início</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="end" id="end-color" />
              <Label htmlFor="end-color">Cor de Fim</Label>
            </div>
          </RadioGroup>
          
          <Separator className="my-4" />

          {/* Seletor de Cor */}
          <h4 className="font-medium mb-2">Escolha a cor para o ponto de {activeSelector === 'start' ? 'Início' : 'Fim'}:</h4>
          <div className="flex flex-wrap gap-2">
            {availableColors.map(color => (
              <Button
                key={color.name}
                variant="outline"
                className={cn(
                    "h-10 w-10 p-0 border-2",
                    currentSelectedColor.name === color.name && "ring-2 ring-offset-2 ring-primary"
                )}
                style={{ backgroundColor: `hsl(${color.hsl})` }}
                onClick={() => handleColorSelect(color)}
                title={color.name}
              >
                {currentSelectedColor.name === color.name && <Check className="h-5 w-5 text-primary-foreground" />}
              </Button>
            ))}
          </div>
        </PopoverContent>
      </Popover>
      
      {/* Exibição das cores selecionadas abaixo */}
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>Início: {startColor.name}</span>
        <span>Fim: {endColor.name}</span>
      </div>
    </div>
  );
}