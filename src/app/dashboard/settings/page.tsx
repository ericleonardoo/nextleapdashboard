import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";

export default function SettingsPage() {
  return (
    <div className="flex flex-1 flex-col gap-6">
      <Card className="glass-card animate-in fade-in-0 slide-in-from-bottom-5 duration-500">
        <CardHeader>
          <CardTitle>Configurações</CardTitle>
          <CardDescription>Gerencie as configurações da sua conta e do aplicativo.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-8">
          <section>
            <h3 className="text-lg font-semibold mb-4">Perfil</h3>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                <Label htmlFor="name">Nome</Label>
                <Input id="name" defaultValue="Seu Nome" className="md:col-span-2 bg-secondary" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" defaultValue="seu-email@exemplo.com" className="md:col-span-2 bg-secondary" />
              </div>
            </div>
          </section>

          <Separator />

          <section>
            <h3 className="text-lg font-semibold mb-4">Aparência</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <Label htmlFor="dark-mode" className="text-base">Modo Escuro</Label>
                  <p className="text-sm text-muted-foreground">
                    Ative para uma experiência visual com cores escuras.
                  </p>
                </div>
                <Switch id="dark-mode" defaultChecked />
              </div>
            </div>
          </section>

          <div className="flex justify-end">
            <Button className="glow-shadow glow-shadow-hover">Salvar Alterações</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
