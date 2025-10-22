'use client';
import { useRouter, useParams } from 'next/navigation';
import { useProjects } from '@/hooks/use-projects';
import { useClients } from '@/hooks/use-clients';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Calendar, FileText, CheckCircle2, Trash2, Edit, Save, X, User, ArrowRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useToast } from '@/hooks/use-toast';
import { useState, useEffect, useMemo } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Checkbox } from '@/components/ui/checkbox';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import Link from 'next/link';
import type { Project, ProjectStatus } from '@/lib/mock-data';

const formatDate = (dateString: string) => {
    try { return format(parseISO(dateString), "dd/MM/yyyy", { locale: ptBR }); }
    catch (error) { return "Data inválida"; }
};

const getProjectStatusVariant = (status: Project['status']) => {
    switch (status) {
        case "Briefing": return "secondary";
        case "Em Desenvolvimento": return "default";
        case "Aguardando Aprovação": return "outline";
        case "Concluído": return "default";
        default: return "outline";
    }
};

const briefingSchema = z.object({
  briefing: z.string().min(10, "O briefing deve ter pelo menos 10 caracteres."),
});
type BriefingFormData = z.infer<typeof briefingSchema>;

const statusOrder: ProjectStatus[] = ['Briefing', 'Em Desenvolvimento', 'Aguardando Aprovação', 'Concluído'];

export default function ProjectDetailsPage() {
    const router = useRouter();
    const params = useParams();
    const { toast } = useToast();
    const { getProjectById, updateProject, deleteProject, toggleTask, isLoaded: projectsLoaded, updateProjectStatus } = useProjects();
    const { getClientById, isLoaded: clientsLoaded } = useClients();

    const [isEditingBriefing, setIsEditingBriefing] = useState(false);
    const projectId = params.id as string;
    
    const { data: project, isLoading: isProjectLoading } = getProjectById(projectId);
    const { data: client, isLoading: isClientLoading } = getClientById(project?.clientId || '');

    const briefingForm = useForm<BriefingFormData>({
        resolver: zodResolver(briefingSchema),
        defaultValues: { briefing: project?.briefing || '' },
    });

    useEffect(() => {
        if (project) {
            briefingForm.reset({ briefing: project.briefing });
        }
    }, [project, briefingForm]);

    if (isProjectLoading || isClientLoading || !projectsLoaded || !clientsLoaded) {
        return <div className="flex items-center justify-center h-full">Carregando...</div>;
    }

    if (!project || !client) {
        return <div className="flex items-center justify-center h-full">Projeto ou cliente não encontrado.</div>;
    }

    const completedTasks = project.tasks.filter(t => t.completed).length;
    const totalTasks = project.tasks.length;
    const allTasksCompleted = completedTasks === totalTasks;
    const progress = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;
    
    const currentStatusIndex = statusOrder.findIndex(s => s === project.status);
    const nextStatus = currentStatusIndex < statusOrder.length - 1 ? statusOrder[currentStatusIndex + 1] : null;

    const handleUpdateBriefing = async (data: BriefingFormData) => {
        if (!project) return;
        await updateProject(project.id, { briefing: data.briefing });
        setIsEditingBriefing(false);
        toast({ title: "Briefing Atualizado!", description: "As informações do briefing foram salvas." });
    };
    
    const handleDeleteProject = async () => {
        if (!project) return;
        await deleteProject(project.id);
        toast({ title: "Projeto Excluído!", variant: "destructive" });
        router.push('/dashboard/projects');
    };
    
    const handleAdvanceStatus = async () => {
        if (nextStatus && project) {
            await updateProjectStatus(project.id, nextStatus);
            toast({
                title: "Projeto Atualizado!",
                description: `O projeto foi movido para "${nextStatus}".`
            });
        }
    };
    
    const handleToggleTask = async (taskId: number) => {
        if (!project) return;
        await toggleTask(project.id, taskId);
    };


    return (
        <div className="flex flex-1 flex-col gap-6 animate-in fade-in-0 slide-in-from-bottom-5 duration-500">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="outline" size="icon" onClick={() => router.back()}>
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div>
                        <h1 className="text-2xl font-bold">{project.name}</h1>
                        <p className="text-muted-foreground">Detalhes e andamento do projeto</p>
                    </div>
                </div>
                 <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" size="sm">
                      <Trash2 className="mr-2 h-4 w-4" />
                      Excluir Projeto
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Esta ação não pode ser desfeita e irá excluir o projeto permanentemente.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction onClick={handleDeleteProject} className="bg-red-600 hover:bg-red-700">Confirmar</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                {/* Coluna Esquerda */}
                <div className="lg:col-span-1 space-y-6">
                    <Card className="glass-card">
                        <CardHeader>
                            <CardTitle>Informações Gerais</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center gap-4">
                                <User className="h-5 w-5 text-muted-foreground" />
                                <span className="text-muted-foreground flex-1">Cliente</span>
                                <Link href={`/dashboard/clients/${client.id}`} className="font-medium text-primary hover:underline">
                                    {client.name}
                                </Link>
                            </div>
                            <div className="flex items-center gap-4">
                                <CheckCircle2 className="h-5 w-5 text-muted-foreground" />
                                <span className="text-muted-foreground flex-1">Status</span>
                                <Badge variant={getProjectStatusVariant(project.status)}>{project.status}</Badge>
                            </div>
                            <div className="flex items-center gap-4">
                                <Calendar className="h-5 w-5 text-muted-foreground" />
                                <span className="text-muted-foreground flex-1">Criado em</span>
                                <span className="font-medium">{formatDate(project.createdAt)}</span>
                            </div>
                            {project.deadline && (
                                <div className="flex items-center gap-4">
                                    <Calendar className="h-5 w-5 text-muted-foreground" />
                                    <span className="text-muted-foreground flex-1">Prazo Final</span>
                                    <span className="font-medium">{formatDate(project.deadline)}</span>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card className="glass-card">
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle>Briefing</CardTitle>
                            {!isEditingBriefing && (
                                <Button variant="ghost" size="icon" onClick={() => setIsEditingBriefing(true)}>
                                    <Edit className="h-4 w-4" />
                                </Button>
                            )}
                        </CardHeader>
                        <CardContent>
                            {isEditingBriefing ? (
                                <form onSubmit={briefingForm.handleSubmit(handleUpdateBriefing)} className="space-y-4">
                                    <Textarea {...briefingForm.register('briefing')} className="min-h-[200px] bg-secondary" />
                                    <div className="flex justify-end gap-2">
                                        <Button type="button" variant="ghost" onClick={() => setIsEditingBriefing(false)}>
                                            <X className="mr-2 h-4 w-4"/> Cancelar
                                        </Button>
                                        <Button type="submit">
                                            <Save className="mr-2 h-4 w-4"/> Salvar
                                        </Button>
                                    </div>
                                </form>
                            ) : (
                                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{project.briefing}</p>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Coluna Direita */}
                <div className="lg:col-span-2 space-y-6">
                    <Card className="glass-card">
                        <CardHeader>
                            <CardTitle>Andamento do Projeto</CardTitle>
                            <CardDescription>
                                {completedTasks} de {totalTasks} tarefas concluídas.
                            </CardDescription>
                            <Progress value={progress} className="mt-2" />
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {project.tasks.map(task => (
                                    <div key={task.id} className="flex items-center gap-4 p-3 rounded-lg bg-secondary/50">
                                        <Checkbox
                                            id={`task-${task.id}`}
                                            checked={task.completed}
                                            onCheckedChange={() => handleToggleTask(task.id)}
                                        />
                                        <label
                                            htmlFor={`task-${task.id}`}
                                            className={`flex-1 text-sm ${task.completed ? 'text-muted-foreground line-through' : ''}`}
                                        >
                                            {task.text}
                                        </label>
                                    </div>
                                ))}
                            </div>
                            {allTasksCompleted && nextStatus && (
                                <div className="mt-6 flex flex-col items-center justify-center gap-4 border-t pt-6">
                                     <p className="text-sm text-center text-muted-foreground">Todas as tarefas foram concluídas!</p>
                                    <Button onClick={handleAdvanceStatus}>
                                        Avançar para "{nextStatus}"
                                        <ArrowRight className="ml-2 h-4 w-4" />
                                    </Button>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
