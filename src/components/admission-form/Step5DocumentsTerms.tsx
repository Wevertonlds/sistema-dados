import { Control } from "react-hook-form";
import { FormField, FormControl, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Upload } from "lucide-react";

interface Step5DocumentsTermsProps {
  control: Control<any>;
}

export function Step5DocumentsTerms({ control }: Step5DocumentsTermsProps) {
  // Simulação de upload
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      alert(`${event.target.files.length} arquivo(s) selecionado(s). A funcionalidade de upload real será implementada com um banco de dados.`);
    }
  };

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Upload de Documentos</CardTitle>
          <CardDescription>Anexe os documentos necessários (simulação).</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <FormItem>
              <FormLabel>RG e CPF</FormLabel>
              <FormControl>
                <Input type="file" onChange={handleFileChange} />
              </FormControl>
            </FormItem>
            <FormItem>
              <FormLabel>Comprovante de Residência</FormLabel>
              <FormControl>
                <Input type="file" onChange={handleFileChange} />
              </FormControl>
            </FormItem>
            <FormItem>
              <FormLabel>Contrato Social (se aplicável)</FormLabel>
              <FormControl>
                <Input type="file" onChange={handleFileChange} />
              </FormControl>
            </FormItem>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-6 border-t pt-8">
        <FormField
          control={control}
          name="digitalSignature"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Assinatura Digital</FormLabel>
              <FormControl>
                <Input placeholder="Digite seu nome completo para assinar" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name="lgpdAccepted"
          render={({ field }) => (
            <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
              <FormControl>
                <Checkbox checked={field.value} onCheckedChange={field.onChange} />
              </FormControl>
              <div className="space-y-1 leading-none">
                <FormLabel>Termo de Consentimento (LGPD)</FormLabel>
                <p className="text-sm text-muted-foreground">
                  Declaro que li e concordo com os termos de uso e a política de privacidade de dados.
                </p>
                <FormMessage />
              </div>
            </FormItem>
          )}
        />
      </div>
    </div>
  );
}