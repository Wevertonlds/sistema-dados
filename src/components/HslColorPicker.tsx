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

// Componente Slider customizado para HSL
const HslSlider = ({ label, value, min, max, onChange, backgroundStyle }: { 
    label: string, 
    value: number, 
    min: number, 
    max: number, 
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void,
    backgroundStyle: React.CSSProperties
}) => (
    <div className="space-y-1">
        <div className="flex justify-between items-center">
            <Label htmlFor={label} className="text-xs">{label} ({min}-{max})</Label>
            <span className="text-xs font-medium">{value}</span>
        </div>
        <div className="relative h-6 rounded-full overflow-hidden">
            <input
                id={label}
                type="range"
                min={min}
                max={max}
                value={value}
                onChange={onChange}
                className="absolute inset-0 w-full h-full appearance-none bg-transparent cursor-pointer z-10"
                style={{
                    // Estilo para o thumb (o círculo que arrasta)
                    '--tw-ring-color': `hsl(${value} 85% 45%)`,
                    '--tw-ring-offset-color': 'var(--background)',
                } as React.CSSProperties}
            />
            <div 
                className="absolute inset-0 rounded-full" 
                style={backgroundStyle}
            />
        </div>
    </div>
);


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
    const val = parseInt(e.target.value) || 0;
    setH(val);
    updateColor(val, s, l, name);
  };

  const handleSChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value) || 0;
    setS(val);
    updateColor(h, val, l, name);
  };

  const handleLChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value) || 0;
    setL(val);
    updateColor(h, s, val, name);
  };
  
  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newName = e.target.value;
    setName(newName);
    updateColor(h, s, l, newName);
  };
  
  // Estilos de fundo para os sliders
  const hueBackground = {
    backgroundImage: 'linear-gradient(to right, hsl(0, 100%, 50%), hsl(60, 100%, 50%), hsl(120, 100%, 50%), hsl(180, 100%, 50%), hsl(240, 100%, 50%), hsl(300, 100%, 50%), hsl(360, 100%, 50%))',
  };

  const saturationBackground = {
    backgroundImage: `linear-gradient(to right, hsl(${h}, 0%, ${l}%), hsl(${h}, 100%, ${l}%))`,
  };

  const lightnessBackground = {
    backgroundImage: `linear-gradient(to right, hsl(${h}, ${s}%, 0%), hsl(${h}, ${s}%, 50%), hsl(${h}, ${s}%, 100%))`,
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

      <div className="space-y-4">
        <HslSlider 
            label="H (Tonalidade)" 
            value={h} 
            min={0} 
            max={360} 
            onChange={handleHChange} 
            backgroundStyle={hueBackground}
        />
        <HslSlider 
            label="S (Saturação)" 
            value={s} 
            min={0} 
            max={100} 
            onChange={handleSChange} 
            backgroundStyle={saturationBackground}
        />
        <HslSlider 
            label="L (Luminosidade)" 
            value={l} 
            min={0} 
            max={100} 
            onChange={handleLChange} 
            backgroundStyle={lightnessBackground}
        />
      </div>
    </div>
  );
}