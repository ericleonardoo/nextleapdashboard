'use client';
import { useRouter, useParams } from 'next/navigation';
import { useClients } from '@/hooks/use-clients';
import { useProjects } from '@/hooks/use-projects';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Mail, Phone, Package, DollarSign, Repeat, Calendar, Info, FileText, PlusCircle, Trash2, RefreshCcw, Link as LinkIcon, GitBranch, Globe, FolderKanban } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { format, parseISO, isAfter } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AnimatedCounter } from '@/components/animated-counter';
import { useToast } from '@/hooks/use-toast';
import { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import Link from 'next/link';
import type { Project } from '@/lib/mock-data';


const formatDate = (dateString: string) => {
    try {
        const date = parseISO(dateString);
        return format(date, "dd/MM/yyyy", { locale: ptBR });
    } catch (error) {
        return "Data inválida";
    }
};

const getStatusVariant = (status: 'Ativo' | 'Pendente' | 'Cancelado' | 'Pago') => {
    switch (status) {
      case "Ativo": return "default";
      case "Pendente": return "secondary";
      case "Cancelado": return "destructive";
      case "Pago": return "default";
      default: return "outline";
    }
};

const getProjectStatusVariant = (status: Project['status']) => {
    switch (status) {
        case "Briefing": return "secondary";
        case "Em Desenvolvimento": return "default";
        case "Aguardando Aprovação": return "outline";
        case "Concluído": return "default";
        default: return "outline";
    }
}


const addServiceSchema = z.object({
  description: z.string().min(1, "A descrição é obrigatória."),
  price: z.coerce.number({ invalid_type_error: "O preço deve ser um número." }).min(0, "O preço não pode ser negativo.").optional(),
  version: z.string().optional(),
});
type AddServiceFormData = z.infer<typeof addServiceSchema>;

const addProjectSchema = z.object({
    name: z.string().min(1, "O nome do projeto é obrigatório."),
    briefing: z.string().min(10, "O briefing deve ter pelo menos 10 caracteres."),
    deadline: z.string().optional(),
});
type AddProjectFormData = z.infer<typeof addProjectSchema>;


export default function ClientProfilePage() {
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const { getClientById, addServiceToClient, deleteClient, reactivateClient, isLoaded: clientsLoaded } = useClients();
  const { getProjectsByClientId, addProject, isLoaded: projectsLoaded } = useProjects();
  
  const [isAddServiceOpen, setAddServiceOpen] = useState(false);
  const [isAddProjectOpen, setAddProjectOpen] = useState(false);
  
  const clientId = params.id as string;
  
  const { data: client, isLoading: isClientLoading } = getClientById(clientId);
  const clientProjects = useMemo(() => clientId ? getProjectsByClientId(clientId) : [], [getProjectsByClientId, clientId]);


  const serviceForm = useForm<AddServiceFormData>({
    resolver: zodResolver(addServiceSchema),
    defaultValues: { description: "", price: 0, version: "" },
  });

  const projectForm = useForm<AddProjectFormData>({
    resolver: zodResolver(addProjectSchema),
    defaultValues: { name: "", briefing: "", deadline: "" },
  });


  if (isClientLoading || !clientsLoaded || !projectsLoaded) {
    return <div className="flex items-center justify-center h-full">Carregando...</div>;
  }

  if (!client) {
    return (
      <div className="flex items-center justify-center h-full">
        Cliente não encontrado.
      </div>
    );
  }

  const totalSpent = client.services?.reduce((acc, service) => acc + service.price, 0) || 0;

  const handleAddService = (data: AddServiceFormData) => {
    if (!clientId) return;

    const serviceData = {
        description: data.description,
        price: client.productType === 'Assinatura' ? 0 : (data.price || 0),
        version: data.version
    };

    addServiceToClient(clientId, serviceData);
    toast({
      title: "Serviço Adicionado!",
      description: `O serviço "${data.description}" foi adicionado para ${client.name}.`,
    });
    setAddServiceOpen(false);
    serviceForm.reset();
  };

  const handleAddProject = (data: AddProjectFormData) => {
    if (!clientId) return;

    addProject({
        clientId: clientId,
        name: data.name,
        briefing: data.briefing,
        deadline: data.deadline || undefined,
    });
    toast({
      title: "Projeto Adicionado!",
      description: `O projeto "${data.name}" foi criado para ${client.name}.`,
    });
    setAddProjectOpen(false);
    projectForm.reset();
  };
  
  const handleDeleteClient = () => {
    if (!clientId) return;
    deleteClient(clientId, () => {
      toast({
        title: "Cliente excluído!",
        description: "O cliente foi removido com sucesso.",
        variant: "destructive",
      });
      router.push('/dashboard/clients');
    });
  }

  const handleReactivateClient = () => {
    if (!clientId) return;
    reactivateClient(clientId);
    toast({
      title: "Cliente Reativado!",
      description: "A assinatura do cliente foi reativada com sucesso.",
    });
  }

  const thirtyDaysAfterSubscription = new Date(client.subscriptionDate);
  thirtyDaysAfterSubscription.setDate(thirtyDaysAfterSubscription.getDate() + 30);
  const isAfter30Days = isAfter(new Date(), thirtyDaysAfterSubscription);


  return (
    <div className="flex flex-1 flex-col gap-6 animate-in fade-in-0 slide-in-from-bottom-5 duration-500">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-2xl font-bold">Perfil do Cliente</h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1 space-y-6">
          <Card className="glass-card">
            <CardHeader className="flex-row items-center gap-4">
              <Avatar className="h-16 w-16 border-2 border-primary">
                <AvatarImage src={`https://i.pravatar.cc/150?u=${client.email}`} />
                <AvatarFallback>{client.name ? client.name.charAt(0) : 'C'}</AvatarFallback>
              </Avatar>
              <div>
                <CardTitle className="text-2xl">{client.name}</CardTitle>
                <CardDescription>Cliente desde {formatDate(client.subscriptionDate)}</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <Mail className="h-5 w-5 text-muted-foreground" />
                <span className="text-muted-foreground flex-1">Email</span>
                <span className="font-medium text-right">{client.email}</span>
              </div>
              {client.phone && (
                <div className="flex items-center gap-4">
                  <Phone className="h-5 w-5 text-muted-foreground" />
                  <span className="text-muted-foreground flex-1">Telefone</span>
                  <span className="font-medium">{client.phone}</span>
                </div>
              )}
              {client.websiteUrl && (
                  <div className="flex items-center gap-4">
                    <LinkIcon className="h-5 w-5 text-muted-foreground" />
                    <span className="text-muted-foreground flex-1">Link do Site</span>
                    <Link href={client.websiteUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-primary hover:underline truncate">
                        {client.websiteUrl}
                    </Link>
                  </div>
              )}
              <div className="flex items-center gap-4">
                <Info className="h-5 w-5 text-muted-foreground" />
                <span className="text-muted-foreground flex-1">Status</span>
                <Badge variant={getStatusVariant(client.status)}>{client.status}</Badge>
              </div>
              {client.notes && (
                <div className="flex flex-col gap-2 pt-2">
                    <div className="flex items-center gap-4">
                      <FileText className="h-5 w-5 text-muted-foreground" />
                      <h4 className="text-muted-foreground">Observações</h4>
                    </div>
                    <p className="text-sm bg-secondary p-3 rounded-md border">{client.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader>
              <CardTitle>Detalhes do Produto/Serviço</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                  <Package className="h-5 w-5 text-muted-foreground" />
                  <span className="text-muted-foreground flex-1">Produto</span>
                  <span className="font-medium">{client.productType}</span>
              </div>
               {client.websiteName && (
                <div className="flex items-center gap-4">
                  <Globe className="h-5 w-5 text-muted-foreground" />
                  <span className="text-muted-foreground flex-1">Nome do Site</span>
                  <span className="font-medium">{client.websiteName}</span>
                </div>
              )}
              {client.productType === 'Assinatura' ? (
                <>
                  <div className="flex items-center gap-4">
                    <DollarSign className="h-5 w-5 text-muted-foreground" />
                    <span className="text-muted-foreground flex-1">Plano</span>
                    <span className="font-medium">{client.plan}</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <Repeat className="h-5 w-5 text-muted-foreground" />
                    <span className="text-muted-foreground flex-1">Ciclo</span>
                    <span className="font-medium">{client.paymentType}</span>
                  </div>
                    <div className="flex items-center gap-4">
                    <Calendar className="h-5 w-5 text-muted-foreground" />
                    <span className="text-muted-foreground flex-1">Próximo Pagamento</span>
                    <span className="font-medium">{formatDate(client.paymentDate)}</span>
                  </div>
                </>
              ) : (
                <div className="flex items-center gap-4">
                  <DollarSign className="h-5 w-5 text-muted-foreground" />
                  <span className="text-muted-foreground flex-1">Valor Pago</span>
                  <span className="font-medium">R$ {client.price?.toLocaleString('pt-BR')}</span>
                </div>
              )}
               {client.productType === 'Site Único' && (
                <div className={`text-xs p-2 rounded-md ${isAfter30Days ? 'bg-red-900/50 text-red-300' : 'bg-green-900/50 text-green-300'}`}>
                  {isAfter30Days 
                    ? `Período de garantia de 30 dias expirou em ${formatDate(thirtyDaysAfterSubscription.toISOString())}. Manutenções são cobradas.`
                    : `Cliente em período de garantia de 30 dias para bugs. Expira em ${formatDate(thirtyDaysAfterSubscription.toISOString())}.`}
                </div>
              )}
            </CardContent>
          </Card>
          
          <Card className="glass-card">
              <CardHeader>
                  <CardTitle>Ações</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                 {(client.status === 'Pendente' || client.status === 'Cancelado') && client.productType === 'Assinatura' && (
                    <Button variant="outline" className="w-full" onClick={handleReactivateClient}>
                      <RefreshCcw className="mr-2 h-4 w-4" />
                      Reativar Assinatura
                    </Button>
                  )}
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" className="w-full">
                      <Trash2 className="mr-2 h-4 w-4" />
                      Excluir Cliente
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Essa ação não pode ser desfeita. Isso irá excluir permanentemente o cliente e remover seus dados de nossos servidores.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction onClick={handleDeleteClient}>Confirmar</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </CardContent>
          </Card>

        </div>

        <div className="lg:col-span-2 space-y-6">
            <Card className="glass-card">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Projetos do Cliente</CardTitle>
                    <Dialog open={isAddProjectOpen} onOpenChange={setAddProjectOpen}>
                        <DialogTrigger asChild>
                            <Button size="sm" variant="outline">
                                <PlusCircle className="mr-2 h-4 w-4" />
                                Novo Projeto
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="glass-card">
                            <DialogHeader>
                                <DialogTitle>Novo Projeto para {client.name}</DialogTitle>
                            </DialogHeader>
                            <Form {...projectForm}>
                                <form onSubmit={projectForm.handleSubmit(handleAddProject)} className="space-y-4 py-4">
                                    <FormField control={projectForm.control} name="name" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Nome do Projeto</FormLabel>
                                            <FormControl>
                                                <Input placeholder="Ex: Landing Page de Lançamento" {...field} className="bg-secondary" />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />
                                    <FormField control={projectForm.control} name="briefing" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Briefing Inicial</FormLabel>
                                            <FormControl>
                                                <Textarea placeholder="Descreva os objetivos, público-alvo e requisitos do projeto." {...field} className="bg-secondary" />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />
                                     <FormField control={projectForm.control} name="deadline" render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Prazo Final (Opcional)</FormLabel>
                                            <FormControl>
                                                <Input type="date" {...field} className="bg-secondary" />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />
                                    <Button type="submit" className="w-full">Criar Projeto</Button>
                                </form>
                            </Form>
                        </DialogContent>
                    </Dialog>
                  </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Projeto</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Prazo</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {clientProjects.length > 0 ? (
                                clientProjects.map(project => (
                                    <TableRow key={project.id} className="cursor-pointer" onClick={() => router.push(`/dashboard/projects/${project.id}`)}>
                                        <TableCell className="font-medium">{project.name}</TableCell>
                                        <TableCell><Badge variant={getProjectStatusVariant(project.status)}>{project.status}</Badge></TableCell>
                                        <TableCell>{project.deadline ? formatDate(project.deadline) : 'N/A'}</TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={3} className="text-center text-muted-foreground py-10">
                                        Nenhum projeto registrado para este cliente.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

          <Card className="glass-card">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Histórico de Serviços</CardTitle>
                <Dialog open={isAddServiceOpen} onOpenChange={setAddServiceOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm" className="glow-shadow glow-shadow-hover">
                      <PlusCircle className="mr-2 h-4 w-4" />
                      Adicionar Serviço
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="glass-card">
                    <DialogHeader>
                      <DialogTitle>Adicionar Novo Serviço</DialogTitle>
                      <DialogDescription>
                        Registre um novo serviço ou manutenção para {client.name}.
                      </DialogDescription>
                    </DialogHeader>
                    <Form {...serviceForm}>
                      <form onSubmit={serviceForm.handleSubmit(handleAddService)} className="space-y-4 py-4">
                        <FormField
                          control={serviceForm.control}
                          name="description"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Descrição do Serviço</FormLabel>
                              <FormControl>
                                <Textarea placeholder="Ex: Troca de imagem na página inicial" {...field} className="bg-secondary" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={serviceForm.control}
                          name="version"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Versão do Site</FormLabel>
                              <FormControl>
                                <Input placeholder="Ex: 1.0.1" {...field} className="bg-secondary" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        {client.productType !== 'Assinatura' && (
                           <FormField
                            control={serviceForm.control}
                            name="price"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Valor Cobrado</FormLabel>
                                <FormControl>
                                  <div className="relative">
                                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">R$</span>
                                    <Input type="number" min="0" placeholder="50.00" {...field} className="bg-secondary pl-8" onChange={e => field.onChange(parseFloat(e.target.value) || 0)}/>
                                  </div>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        )}
                        <Button type="submit" className="w-full">Adicionar</Button>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Serviço</TableHead>
                    <TableHead>Versão</TableHead>
                    <TableHead>Data</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {client.services?.length ? (
                    client.services.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map((service, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{service.description}</TableCell>
                        <TableCell>
                          {service.version && (
                            <Badge variant="outline" className="flex items-center gap-1.5">
                              <GitBranch className="h-3 w-3" />
                              {service.version}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>{formatDate(service.date)}</TableCell>
                        <TableCell className="text-right">R$ {service.price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-muted-foreground py-10">
                        Nenhum serviço registrado.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
          
          <Card className="glass-card text-center">
            <CardHeader>
                <CardDescription>Total Gasto pelo Cliente</CardDescription>
                <CardTitle className="text-4xl">
                    R$ <AnimatedCounter value={totalSpent} />
                </CardTitle>
            </CardHeader>
          </Card>
        </div>
      </div>
    </div>
  );
