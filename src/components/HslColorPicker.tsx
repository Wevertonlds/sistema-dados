import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { PrimaryColor } from "@/contexts/SettingsContext";
import { cn } from "@/lib/utils";

interface HslColorPickerProps {
  currentColor: PrimaryColor;
  onColorChange: (newColor: PrimaryColor) => void;
}

// Função para parsear HSL string (ex: "215 85% 45%")
function parseHsl(hsl: string): { h: number, s: number, l: number } {
    const parts = hsl.match(/(\d+)\s(\d+)%\s(\d+)%/);
    if (parts) {
        return { h: parseInt(parts[1]), s: parseInt(parts[2]), l: parseInt(parts[3]) };
    }
    return { h: 0, s: 0, l: 50 }; // Default gray
}

export function HslColorPicker({ currentColor, onColorChange }: HslColorPickerProps) {
  const [h, setH] = useState(0);
  const [s, setS] = useState(0);
  const [l, setL] = useState(0);
  const [name, setName] = useState(currentColor.name);

  useEffect(() => {
    const { h, s, l } = parseHsl(currentColor.hsl);
    setH(h);
    setS(s);
    setL(l);
    setName(currentColor.name);
  }, [currentColor]);

  const updateColor = (newH: number, newS: number, newL: number, newName: string) => {
    const newHsl = `${newH} ${newS}% ${newL}%`;
    onColorChange({ name: newName, hsl: newHsl });
  };

  const handleHChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Math.min(360, Math.max(0, parseInt(e.target.value) || 0));
    setH(val);
    updateColor(val, s, l, name);
  };

  const handleSChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Math.min(100, Math.max(0, parseInt(e.target.value) || 0));
    setS(val);
    updateColor(h, val, l, name);
  };

  const handleLChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Math.min(100, Math.max(0, parseInt(e.target.value) || 0));
    setL(val);
    updateColor(h, s, val, name);
  };
  
  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newName = e.target.value;
    setName(newName);
    updateColor(h, s, l, newName);
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="color-name">Nome da Cor (Opcional)</Label>
        <Input id="color-name" value={name} onChange={handleNameChange} placeholder="Ex: Vermelho Personalizado" />
      </div>
      
      <Separator />

      <div className="flex items-center gap-4">
        <div 
          className="w-12 h-12 rounded-full border-2 shrink-0" 
          style={{ backgroundColor: `hsl(${h} ${s}% ${l}%)` }}
        />
        <div className="flex-1">
            <p className="text-sm font-medium">HSL: {h} {s}% {l}%</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="space-y-1">
          <Label htmlFor="hue" className="text-xs">H (0-360)</Label>
          <Input id="hue" type="number" min={0} max={360} value={h} onChange={handleHChange} className="h-8" />
        </div>
        <div className="space-y-1">
          <Label htmlFor="saturation" className="text-xs">S (0-100)</Label>
          <Input id="saturation" type="number" min={0} max={100} value={s} onChange={handleSChange} className="h-8" />
        </div>
        <div className="space-y-1">
          <Label htmlFor="lightness" className="text-xs">L (0-100)</Label>
          <Input id="lightness" type="number" min={0} max={100} value={l} onChange={handleLChange} className="h-8" />
        </div>
      </div>
    </div>
  );
}