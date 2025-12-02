import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Palette, Check, ChevronDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { PrimaryColor } from "@/contexts/SettingsContext";
import { cn } from "@/lib/utils";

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
    setIsPopoverOpen(false);
  };

  const currentGradientStyle = useMemo(() => ({
    backgroundImage: `linear-gradient(to right, hsl(${startColor.hsl}), hsl(${endColor.hsl}))`,
  }), [startColor, endColor]);

  return (
    <div className="space-y-2">
      <Label className="flex items-center gap-2"><Palette className="w-4 h-4" /> {label}</Label>
      
      {/* Visualização do Gradiente */}
      <div className="h-10 w-full rounded-md border overflow-hidden" style={currentGradientStyle}>
        {/* Botões de seleção de cor */}
        <div className="flex h-full">
          <Button
            variant="ghost"
            className={cn(
              "flex-1 h-full rounded-none border-r border-white/20 text-white/80 hover:bg-white/10",
              activeSelector === 'start' && 'ring-2 ring-offset-2 ring-white/80 ring-offset-transparent'
            )}
            onClick={() => { setActiveSelector('start'); setIsPopoverOpen(true); }}
          >
            Início
          </Button>
          <Button
            variant="ghost"
            className={cn(
              "flex-1 h-full rounded-none text-white/80 hover:bg-white/10",
              activeSelector === 'end' && 'ring-2 ring-offset-2 ring-white/80 ring-offset-transparent'
            )}
            onClick={() => { setActiveSelector('end'); setIsPopoverOpen(true); }}
          >
            Fim
          </Button>
        </div>
      </div>

      {/* Popover para Seleção de Cor */}
      <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" className="w-full justify-between">
            Selecionar Cor de {activeSelector === 'start' ? 'Início' : 'Fim'}
            <ChevronDown className="w-4 h-4 ml-2" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[--radix-popover-trigger-width] p-2">
          <h4 className="font-medium mb-2">Escolha a cor:</h4>
          <div className="flex flex-wrap gap-2">
            {availableColors.map(color => (
              <Button
                key={color.name}
                variant="outline"
                className="h-10 w-10 p-0"
                style={{ backgroundColor: `hsl(${color.hsl})` }}
                onClick={() => handleColorSelect(color)}
                title={color.name}
              >
                {(activeSelector === 'start' && startColor.name === color.name) || 
                 (activeSelector === 'end' && endColor.name === color.name) ? 
                  <Check className="h-5 w-5 text-primary-foreground" /> : null}
              </Button>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}