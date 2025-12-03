import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ReviewSectionProps {
  title: string;
  icon: React.ElementType;
  data: { label: string; value: React.ReactNode }[];
  children?: React.ReactNode;
}

export function ReviewSection({ title, icon: Icon, data, children }: ReviewSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Icon className="w-5 h-5" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-6">
          {data.map(({ label, value }) => (
            <div key={label} className="space-y-1">
              <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
              <dd className="text-base font-semibold">{value || "Não informado"}</dd>
            </div>
          ))}
        </dl>
        {children}
      </CardContent>
    </Card>
  );
}