import { Control } from "react-hook-form";
import { FormField, FormControl, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";

interface Step4BankDetailsProps {
  control: Control<any>;
}

export function Step4BankDetails({ control }: Step4BankDetailsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <FormField
        control={control}
        name="bankDetails.bank"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Banco</FormLabel>
            <FormControl>
              <Input placeholder="Nome ou número do banco" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="bankDetails.agency"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Agência</FormLabel>
            <FormControl>
              <Input placeholder="0000" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="bankDetails.account"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Conta Corrente (com dígito)</FormLabel>
            <FormControl>
              <Input placeholder="00000-0" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}