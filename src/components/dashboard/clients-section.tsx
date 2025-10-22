'use client';

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import type { Client } from "@/lib/mock-data";
import { ListFilter, PlusCircle, Search } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { DropdownMenuCheckboxItemProps } from "@radix-ui/react-dropdown-menu";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ScrollArea } from "../ui/scroll-area";
import { useRouter } from "next/navigation";
import type { NewClientData } from "@/hooks/use-clients";

type Checked = DropdownMenuCheckboxItemProps["checked"];

const formatDate = (dateString: string) => {
    try {
        const date = parseISO(dateString);
        return format(date, "dd/MM/yyyy", { locale: ptBR });
    } catch (error) {
        return "Data inválida";
    }
}

const clientSchema = z.object({
  name: z.string().min(1, "O nome é obrigatório."),
  email: z.string().email("Por favor, insira um email válido."),
  phone: z.string().optional(),
  websiteName: z.string().optional(),
  websiteUrl: z.string().url("Por favor, insira uma URL válida.").optional().or(z.literal('')),
  productType: z.enum(["Assinatura", "Site Único"]),
  plan: z.enum(["Básico", "VIP"]).optional(),
  paymentType: z.enum(["Mensal", "Trimestral", "Anual"]).optional(),
  price: z.coerce.number({ invalid_type_error: "O valor deve ser um número." }).optional(),
  notes: z.string().optional(),
}).refine(data => {
    if (data.productType === 'Assinatura') {
        return !!data.plan && !!data.paymentType;
    }
    return true;
}, {
    message: "Plano e ciclo de pagamento são obrigatórios para assinaturas.",
    path: ["plan"],
}).refine(data => {
    if (data.productType === 'Site Único') {
        return data.price !== undefined && data.price >= 0;
    }
    return true;
}, {
    message: "O valor não pode ser negativo.",
    path: ["price"],
});


type ClientFormData = z.infer<typeof clientSchema>;

interface ClientsSectionProps {
  clients: Client[];
  onAddClient: (data: NewClientData) => void;
}

export function ClientsSection({ clients, onAddClient }: ClientsSectionProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const { toast } = useToast();
  const [isAddDialogOpen, setAddDialogOpen] = useState(false);
  const router = useRouter();


  const [showActive, setShowActive] = useState<Checked>(true);
  const [showPending, setShowPending] = useState<Checked>(true);
  const [showCanceled, setShowCanceled] = useState<Checked>(true);
  const [showPaid, setShowPaid] = useState<Checked>(true);


  const form = useForm<ClientFormData>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      websiteName: "",
      websiteUrl: "",
      productType: "Assinatura",
      plan: "Básico",
      paymentType: "Mensal",
      notes: "",
      price: 0,
    },
  });

  const productType = form.watch("productType");

  const filteredClients = clients
    .filter(client => {
      if (!showActive && client.status === 'Ativo') return false;
      if (!showPending && client.status === 'Pendente') return false;
      if (!showCanceled && client.status === 'Cancelado') return false;
      if (!showPaid && client.status === 'Pago') return false;
      return true;
    })
    .filter(client =>
      client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

  const getStatusVariant = (status: Client['status']) => {
    switch (status) {
      case "Ativo": return "default";
      case "Pendente": return "secondary";
      case "Cancelado": return "destructive";
      case "Pago": return "default";
      default: return "outline";
    }
  };
  
  const handleFormSubmit = async (data: ClientFormData) => {
    await onAddClient(data);
    setAddDialogOpen(false);
    form.reset();
    toast({
        title: "Cliente adicionado!",
        description: `${data.name} foi adicionado com sucesso.`,
    });
  }
  
  const handleRowClick = (client: Client) => {
    router.push(`/dashboard/clients/${client.id}`);
  }

  return (
    <>
      <Card className="glass-card w-full animate-in fade-in-0 slide-in-from-bottom-5 duration-500">
        <CardHeader>
          <div className="flex items-center justify-between">
              <div>
                  <CardTitle>Clientes</CardTitle>
                  <CardDescription>Gerencie seus clientes e veja seus detalhes.</CardDescription>
              </div>
              <div className="flex items-center gap-2">
                  <div className="relative">
                       <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                       <Input
                          type="search"
                          placeholder="Buscar por nome ou email..."
                          className="pl-8 sm:w-[300px] md:w-[200px] lg:w-[300px] bg-secondary"
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                      />
                  </div>
                  <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="sm" className="h-9 gap-1">
                              <ListFilter className="h-3.5 w-3.5" />
                              <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">Filtro</span>
                          </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Filtrar por status</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuCheckboxItem checked={showActive} onCheckedChange={setShowActive}>Ativo</DropdownMenuCheckboxItem>
                          <DropdownMenuCheckboxItem checked={showPaid} onCheckedChange={setShowPaid}>Pago</DropdownMenuCheckboxItem>
                          <DropdownMenuCheckboxItem checked={showPending} onCheckedChange={setShowPending}>Pendente</DropdownMenuCheckboxItem>
                          <DropdownMenuCheckboxItem checked={showCanceled} onCheckedChange={setShowCanceled}>Cancelado</DropdownMenuCheckboxItem>
                      </DropdownMenuContent>
                  </DropdownMenu>

                  <Dialog open={isAddDialogOpen} onOpenChange={(open) => { setAddDialogOpen(open); if(!open) form.reset();}}>
                      <DialogTrigger asChild>
                          <Button size="sm" className="h-9 gap-1 glow-shadow glow-shadow-hover">
                              <PlusCircle className="h-3.5 w-3.5" />
                              <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">Adicionar Cliente</span>
                          </Button>
                      </DialogTrigger>
                      <DialogContent className="glass-card sm:max-w-[480px]">
                          <DialogHeader>
                              <DialogTitle>Adicionar Novo Cliente</DialogTitle>
                              <DialogDescription>Preencha os detalhes do novo cliente.</DialogDescription>
                          </DialogHeader>
                          <ScrollArea className="max-h-[70vh] p-4">
                            <Form {...form}>
                              <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4">
                                <FormField
                                  control={form.control}
                                  name="name"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>Nome do Cliente</FormLabel>
                                      <FormControl>
                                        <Input placeholder="Nome do Cliente" {...field} className="bg-secondary" />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                <FormField
                                  control={form.control}
                                  name="email"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>Email</FormLabel>
                                      <FormControl>
                                        <Input type="email" placeholder="cliente@email.com" {...field} className="bg-secondary" />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                <FormField
                                  control={form.control}
                                  name="phone"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>Telefone</FormLabel>
                                      <FormControl>
                                        <Input type="tel" placeholder="(11) 99999-9999" {...field} className="bg-secondary" />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                 <FormField
                                  control={form.control}
                                  name="websiteName"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>Nome do Site</FormLabel>
                                      <FormControl>
                                        <Input placeholder="Meu Site Incrível" {...field} className="bg-secondary" />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                <FormField
                                  control={form.control}
                                  name="websiteUrl"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>URL do Site</FormLabel>
                                      <FormControl>
                                        <Input type="url" placeholder="https://exemplo.com" {...field} className="bg-secondary" />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                
                                <FormField
                                  control={form.control}
                                  name="productType"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>Tipo de Produto</FormLabel>
                                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                          <SelectTrigger className="bg-secondary">
                                            <SelectValue placeholder="Selecione o tipo" />
                                          </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                          <SelectItem value="Assinatura">Assinatura (recorrente)</SelectItem>
                                          <SelectItem value="Site Único">Site Único (pagamento único)</SelectItem>
                                        </SelectContent>
                                      </Select>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                
                                {productType === 'Assinatura' && (
                                  <div className="grid grid-cols-2 gap-4">
                                    <FormField
                                      control={form.control}
                                      name="plan"
                                      render={({ field }) => (
                                        <FormItem>
                                          <FormLabel>Plano</FormLabel>
                                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                              <SelectTrigger className="bg-secondary">
                                                <SelectValue placeholder="Selecione um plano" />
                                              </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                              <SelectItem value="Básico">Básico - R$ 50/mês</SelectItem>
                                              <SelectItem value="VIP">VIP - R$ 100/mês</SelectItem>
                                            </SelectContent>
                                          </Select>
                                          <FormMessage />
                                        </FormItem>
                                      )}
                                    />
                                    <FormField
                                      control={form.control}
                                      name="paymentType"
                                      render={({ field }) => (
                                        <FormItem>
                                          <FormLabel>Ciclo de Pagamento</FormLabel>
                                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                              <SelectTrigger className="bg-secondary">
                                                <SelectValue placeholder="Selecione o ciclo" />
                                              </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                              <SelectItem value="Mensal">Mensal</SelectItem>
                                              <SelectItem value="Trimestral">Trimestral (5% de desconto)</SelectItem>
                                              <SelectItem value="Anual">Anual (10% de desconto)</SelectItem>
                                            </SelectContent>
                                          </Select>
                                          <FormMessage />
                                        </FormItem>
                                      )}
                                    />
                                  </div>
                                )}

                                {productType === 'Site Único' && (
                                  <FormField
                                    control={form.control}
                                    name="price"
                                    render={({ field }) => (
                                      <FormItem>
                                        <FormLabel>Valor do Site</FormLabel>
                                        <FormControl>
                                           <div className="relative">
                                            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">R$</span>
                                            <Input type="number" min="0" placeholder="1500.00" {...field} className="bg-secondary pl-8" onChange={e => field.onChange(parseFloat(e.target.value) || 0)}/>
                                          </div>
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />
                                )}

                                <FormField
                                  control={form.control}
                                  name="notes"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>Observações</FormLabel>
                                      <FormControl>
                                        <Textarea placeholder="Qualquer nota adicional..." {...field} className="bg-secondary" />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                <Button type="submit" className="w-full glow-shadow glow-shadow-hover">Adicionar Cliente</Button>
                              </form>
                            </Form>
                          </ScrollArea>
                      </DialogContent>
                  </Dialog>
              </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Plano/Produto</TableHead>
                <TableHead className="hidden md:table-cell">Data</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredClients.map((client) => (
                <TableRow key={client.id} onClick={() => handleRowClick(client)} className="cursor-pointer">
                  <TableCell>
                    <div className="font-medium">{client.name}</div>
                    <div className="text-sm text-muted-foreground">{client.email}</div>
                  </TableCell>
                  <TableCell>{client.productType === 'Site Único' ? 'Site Único' : client.plan}</TableCell>
                  <TableCell className="hidden md:table-cell">
                      <ClientDate dateString={client.subscriptionDate} />
                  </TableCell>
                  <TableCell>
                    <Badge variant={getStatusVariant(client.status)}>{client.status}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
           {filteredClients.length === 0 && (
            <div className="text-center py-10 text-muted-foreground">
              Nenhum cliente encontrado.
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
}

function ClientDate({ dateString }: { dateString: string }) {
    const [hydrated, setHydrated] = useState(false);
    const [formattedDate, setFormattedDate] = useState('');

    useEffect(() => {
        setFormattedDate(formatDate(dateString));
        setHydrated(true);
    }, [dateString]);

    if (!hydrated) {
        return <div className="h-4 w-20 rounded bg-muted animate-pulse" />;
    }

    return <>{formattedDate}</>;
}
