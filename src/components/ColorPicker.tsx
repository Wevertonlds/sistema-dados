import { useState, useEffect, useMemo } from "react";
import { HslColorPicker, RgbColorPicker, HsvColorPicker } from "react-colorful";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { PrimaryColor } from "@/contexts/SettingsContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { Palette, SlidersHorizontal, Hash } from "lucide-react";

// Funções de conversão HSL <-> RGB <-> Hex (simplificadas para HSL)
// O react-colorful usa HSV/RGB internamente, mas nosso sistema usa HSL.
// Vamos focar em extrair H, S, L do HSL string e vice-versa.

interface HSL { h: number; s: number; l: number; }

function parseHsl(hsl: string): HSL {
    const parts = hsl.match(/(\d+)\s(\d+)%\s(\d+)%/);
    if (parts) {
        return { h: parseInt(parts[1]), s: parseInt(parts[2]), l: parseInt(parts[3]) };
    }
    return { h: 0, s: 0, l: 50 };
}

function hslToString(hsl: HSL): string {
    return `${Math.round(hsl.h)} ${Math.round(hsl.s)}% ${Math.round(hsl.l)}%`;
}

// Converte HSL para RGB (necessário para exibir o valor HEX)
function hslToRgb(h: number, s: number, l: number): [number, number, number] {
    s /= 100;
    l /= 100;
    let c = (1 - Math.abs(2 * l - 1)) * s,
        x = c * (1 - Math.abs(((h / 60) % 2) - 1)),
        m = l - c / 2,
        r = 0,
        g = 0,
        b = 0;

    if (0 <= h && h < 60) {
        r = c; g = x; b = 0;
    } else if (60 <= h && h < 120) {
        r = x; g = c; b = 0;
    } else if (120 <= h && h < 180) {
        r = 0; g = c; b = x;
    } else if (180 <= h && h < 240) {
        r = 0; g = x; b = c;
    } else if (240 <= h && h < 300) {
        r = x; g = 0; b = c;
    } else if (300 <= h && h < 360) {
        r = c; g = 0; b = x;
    }
    r = Math.round((r + m) * 255);
    g = Math.round((g + m) * 255);
    b = Math.round((b + m) * 255);

    return [r, g, b];
}

function rgbToHex(r: number, g: number, b: number): string {
    const toHex = (c: number) => c.toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

interface ColorPickerProps {
  currentColor: PrimaryColor;
  onColorChange: (newColor: PrimaryColor) => void;
}

export function ColorPicker({ currentColor, onColorChange }: ColorPickerProps) {
  const [hsl, setHsl] = useState<HSL>(parseHsl(currentColor.hsl));
  const [name, setName] = useState(currentColor.name);
  const [activeTab, setActiveTab] = useState("spectrum");

  useEffect(() => {
    setHsl(parseHsl(currentColor.hsl));
    setName(currentColor.name);
  }, [currentColor]);

  const updateColor = (newHsl: HSL, newName: string) => {
    const newHslString = hslToString(newHsl);
    onColorChange({ name: newName, hsl: newHslString });
  };

  const handleHslChange = (newHsl: HSL) => {
    setHsl(newHsl);
    updateColor(newHsl, name);
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newName = e.target.value;
    setName(newName);
    updateColor(hsl, newName);
  };
  
  const [r, g, b] = useMemo(() => hslToRgb(hsl.h, hsl.s, hsl.l), [hsl]);
  const hex = useMemo(() => rgbToHex(r, g, b), [r, g, b]);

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
          style={{ backgroundColor: `hsl(${hsl.h} ${hsl.s}% ${hsl.l}%)` }}
        />
        <div className="flex-1 text-sm">
            <p className="font-medium">HSL: {hsl.h} {hsl.s}% {hsl.l}%</p>
            <p className="text-muted-foreground">HEX: {hex}</p>
        </div>
      </div>
      
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="spectrum" className="gap-2"><Palette className="w-4 h-4" /> Espectro</TabsTrigger>
          <TabsTrigger value="sliders" className="gap-2"><SlidersHorizontal className="w-4 h-4" /> HSL Manual</TabsTrigger>
        </TabsList>
        
        <TabsContent value="spectrum" className="mt-4">
            <HslColorPicker 
                hsl={hsl} 
                onChange={handleHslChange} 
                className="w-full h-[150px] react-colorful-square"
            />
        </TabsContent>
        
        <TabsContent value="sliders" className="mt-4 space-y-4">
            {/* H Slider */}
            <div className="space-y-1">
                <div className="flex justify-between items-center">
                    <Label className="text-xs">H (Matiz)</Label>
                    <span className="text-xs font-medium">{hsl.h}</span>
                </div>
                <input
                    type="range"
                    min={0} max={360}
                    value={hsl.h}
                    onChange={(e) => handleHslChange({ ...hsl, h: parseInt(e.target.value) })}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
                    style={{ background: 'linear-gradient(to right, hsl(0, 100%, 50%), hsl(60, 100%, 50%), hsl(120, 100%, 50%), hsl(180, 100%, 50%), hsl(240, 100%, 50%), hsl(300, 100%, 50%), hsl(360, 100%, 50%))' }}
                />
            </div>
            
            {/* S Slider */}
            <div className="space-y-1">
                <div className="flex justify-between items-center">
                    <Label className="text-xs">S (Saturação)</Label>
                    <span className="text-xs font-medium">{hsl.s}%</span>
                </div>
                <input
                    type="range"
                    min={0} max={100}
                    value={hsl.s}
                    onChange={(e) => handleHslChange({ ...hsl, s: parseInt(e.target.value) })}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
                    style={{ background: `linear-gradient(to right, hsl(${hsl.h}, 0%, ${hsl.l}%), hsl(${hsl.h}, 100%, ${hsl.l}%))` }}
                />
            </div>
            
            {/* L Slider */}
            <div className="space-y-1">
                <div className="flex justify-between items-center">
                    <Label className="text-xs">L (Luminosidade)</Label>
                    <span className="text-xs font-medium">{hsl.l}%</span>
                </div>
                <input
                    type="range"
                    min={0} max={100}
                    value={hsl.l}
                    onChange={(e) => handleHslChange({ ...hsl, l: parseInt(e.target.value) })}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
                    style={{ background: `linear-gradient(to right, hsl(${hsl.h}, ${hsl.s}%, 0%), hsl(${hsl.h}, ${hsl.s}%, 50%), hsl(${hsl.h}, ${hsl.s}%, 100%))` }}
                />
            </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}