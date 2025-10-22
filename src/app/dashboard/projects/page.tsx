'use client';
import { useState } from 'react';
import { useProjects } from '@/hooks/use-projects';
import { useClients } from '@/hooks/use-clients';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PlusCircle, GripVertical } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { DndContext, closestCenter, useSensor, useSensors, PointerSensor, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy, arrayMove } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Project, ProjectStatus } from '@/lib/mock-data';
import { Badge } from '@/components/ui/badge';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import Link from 'next/link';

const projectSchema = z.object({
  name: z.string().min(1, "O nome do projeto é obrigatório."),
  clientId: z.string().min(1, "Selecione um cliente."),
  briefing: z.string().min(10, "O briefing deve ter pelo menos 10 caracteres."),
  deadline: z.string().optional(),
});
type ProjectFormData = z.infer<typeof projectSchema>;

function ProjectCard({ project }: { project: Project }) {
    const { clients, isLoaded } = useClients();
    const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: project.id });
    const style = { transform: CSS.Transform.toString(transform), transition };
    const client = isLoaded && clients?.find(c => c.id === project.clientId);

    const getProjectStatusVariant = (status: Project['status']) => {
        switch (status) {
            case "Briefing": return "secondary";
            case "Em Desenvolvimento": return "default";
            case "Aguardando Aprovação": return "outline";
            case "Concluído": return "default";
            default: return "outline";
        }
    }

    return (
        <Link href={`/dashboard/projects/${project.id}`} passHref>
            <Card ref={setNodeRef} style={style} className="mb-4 bg-card/80 hover:bg-card transition-colors cursor-pointer">
                <CardHeader className="flex flex-row items-start justify-between p-4">
                    <div className="space-y-1">
                        <CardTitle className="text-base">{project.name}</CardTitle>
                        <p className="text-xs text-muted-foreground">{client?.name}</p>
                    </div>
                     <div {...attributes} {...listeners} className="p-2 cursor-grab active:cursor-grabbing">
                        <GripVertical className="h-5 w-5 text-muted-foreground/50" />
                    </div>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <Badge variant={getProjectStatusVariant(project.status)}>{project.status}</Badge>
                        {project.deadline && (
                            <span>
                                Prazo: {format(parseISO(project.deadline), "dd/MM/yy", { locale: ptBR })}
                            </span>
                        )}
                    </div>
                </CardContent>
            </Card>
        </Link>
    );
}

function ProjectColumn({ status, projects }: { status: ProjectStatus, projects: Project[] }) {
    const { setNodeRef } = useSortable({ id: status });
    const statusTitles: Record<ProjectStatus, string> = {
        'Briefing': 'Briefing',
        'Em Desenvolvimento': 'Em Desenvolvimento',
        'Aguardando Aprovação': 'Aguardando Aprovação',
        'Concluído': 'Concluído'
    };

    return (
        <div ref={setNodeRef} className="flex-1 min-w-[280px] bg-secondary/30 rounded-lg p-4">
            <h2 className="text-lg font-semibold mb-4 text-center">{statusTitles[status]} ({projects.length})</h2>
            <SortableContext items={projects.map(p => p.id)} strategy={verticalListSortingStrategy}>
                <div className="space-y-4">
                    {projects.map(project => (
                        <ProjectCard key={project.id} project={project} />
                    ))}
                </div>
            </SortableContext>
        </div>
    );
}

export default function ProjectsPage() {
  const { projects, addProject, updateProjectStatus, isLoaded: projectsLoaded } = useProjects();
  const { clients, isLoaded: clientsLoaded } = useClients();
  const [isFormOpen, setFormOpen] = useState(false);
  const { toast } = useToast();

  const form = useForm<ProjectFormData>({
    resolver: zodResolver(projectSchema),
    defaultValues: { name: "", briefing: "", deadline: "" },
  });
  
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 }}));
  
  const columns: ProjectStatus[] = ['Briefing', 'Em Desenvolvimento', 'Aguardando Aprovação', 'Concluído'];

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over) return;
    
    const activeId = active.id as string;
    const overId = over.id as string;

    const activeProject = (projects || []).find(p => p.id === activeId);
    if (!activeProject) return;
    
    // Check if the item was dropped over a column (a new status)
    const isOverColumn = columns.includes(overId as ProjectStatus);
    
    if (isOverColumn) {
      const newStatus = overId as ProjectStatus;
      if (activeProject.status !== newStatus) {
        await updateProjectStatus(activeId, newStatus);
        toast({
          title: "Status do Projeto Atualizado!",
          description: `O projeto "${activeProject.name}" foi movido para "${newStatus}".`,
        });
      }
    }
  };

  const handleFormSubmit = async (data: ProjectFormData) => {
    await addProject(data);
    toast({ title: "Projeto Adicionado!", description: "O novo projeto foi criado." });
    setFormOpen(false);
    form.reset();
  };
  
  if (!projectsLoaded || !clientsLoaded) {
    return <div className="flex items-center justify-center h-full">Carregando...</div>;
  }

  const projectsByStatus = columns.reduce((acc, status) => {
    acc[status] = (projects || []).filter(p => p.status === status);
    return acc;
  }, {} as Record<ProjectStatus, Project[]>);

  return (
    <div className="flex flex-1 flex-col gap-6 animate-in fade-in-0 slide-in-from-bottom-5 duration-500">
        <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold">Quadro de Projetos</h1>
             <Dialog open={isFormOpen} onOpenChange={setFormOpen}>
                <DialogTrigger asChild>
                    <Button size="sm" className="glow-shadow glow-shadow-hover">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Novo Projeto
                    </Button>
                </DialogTrigger>
                <DialogContent className="glass-card">
                    <DialogHeader>
                        <DialogTitle>Adicionar Novo Projeto</DialogTitle>
                        <DialogDescription>Preencha os detalhes para criar um novo projeto.</DialogDescription>
                    </DialogHeader>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4 py-4">
                             <FormField control={form.control} name="clientId" render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Cliente</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value?.toString()}>
                                        <FormControl>
                                            <SelectTrigger className="bg-secondary">
                                                <SelectValue placeholder="Selecione um cliente" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {(clients || []).map(client => (
                                                <SelectItem key={client.id} value={client.id.toString()}>{client.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )} />
                            <FormField control={form.control} name="name" render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Nome do Projeto</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Ex: Landing Page de Lançamento" {...field} className="bg-secondary" />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )} />
                            <FormField control={form.control} name="briefing" render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Briefing Inicial</FormLabel>
                                    <FormControl>
                                        <Textarea placeholder="Descreva os objetivos, público-alvo e requisitos do projeto." {...field} className="bg-secondary" />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )} />
                             <FormField control={form.control} name="deadline" render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Prazo Final (Opcional)</FormLabel>
                                    <FormControl>
                                        <Input type="date" {...field} className="bg-secondary" />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )} />
                            <Button type="submit" className="w-full">Adicionar Projeto</Button>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>
        </div>

        <div className="flex-1 overflow-x-auto">
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <div className="flex gap-6 min-w-max pb-4">
                    <SortableContext items={columns}>
                        {columns.map(status => (
                            <ProjectColumn key={status} status={status} projects={projectsByStatus[status]} />
                        ))}
                    </SortableContext>
                </div>
            </DndContext>
        </div>
    </div>
  );
}
