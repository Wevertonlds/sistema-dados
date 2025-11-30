import { useState, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Upload, Trash2 } from "lucide-react";
import { toast } from "sonner";

interface ImageUploadProps {
  label: string;
  currentImageUrl: string | null;
  onImageChange: (base64: string | null) => void;
}

export function ImageUpload({ label, currentImageUrl, onImageChange }: ImageUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) { // 2MB limit
        toast.error("A imagem é muito grande. O limite é de 2MB.");
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        onImageChange(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Card>
        <CardContent className="p-4 flex items-center gap-4">
          <div className="w-24 h-24 bg-muted rounded-md flex items-center justify-center overflow-hidden">
            {currentImageUrl ? (
              <img src={currentImageUrl} alt={label} className="w-full h-full object-contain" />
            ) : (
              <span className="text-xs text-muted-foreground text-center">Sem imagem</span>
            )}
          </div>
          <div className="flex-1 space-y-2">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/png, image/jpeg, image/svg+xml"
              className="hidden"
            />
            <Button type="button" onClick={() => fileInputRef.current?.click()} className="w-full gap-2">
              <Upload className="w-4 h-4" />
              Escolher Imagem
            </Button>
            {currentImageUrl && (
              <Button type="button" variant="destructive" onClick={() => onImageChange(null)} className="w-full gap-2">
                <Trash2 className="w-4 h-4" />
                Remover
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}