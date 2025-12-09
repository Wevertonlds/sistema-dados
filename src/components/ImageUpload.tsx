import { useState, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Upload, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { uploadFileToBucket } from "@/lib/storage";

interface ImageUploadProps {
  label: string;
  currentImageUrl: string | null;
  onImageChange: (url: string | null) => void;
}

export function ImageUpload({ label, currentImageUrl, onImageChange }: ImageUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) { // 2MB limit
        toast.error("A imagem é muito grande. O limite é de 2MB.");
        return;
      }

      setIsUploading(true);
      try {
        const { publicUrl } = await uploadFileToBucket(file, 'images');
        onImageChange(publicUrl);
        toast.success("Imagem carregada com sucesso!");
      } catch (error) {
        console.error("Upload failed", error);
        toast.error("Erro ao carregar imagem. Verifique sua conexão.");
      } finally {
        setIsUploading(false);
      }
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
            <Button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full gap-2"
              disabled={isUploading}
            >
              {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              {isUploading ? "Enviando..." : "Escolher Imagem"}
            </Button>
            {currentImageUrl && (
              <Button type="button" variant="destructive" onClick={() => onImageChange(null)} className="w-full gap-2" disabled={isUploading}>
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
