'use client';

import React, { createContext, useContext, useState, ReactNode, useCallback } from 'react';
import { useCollection, useDoc, useFirestore } from '@/firebase';
import { collection, doc, addDoc, updateDoc, deleteDoc, query, orderBy } from 'firebase/firestore';
import type { Project, ProjectTask, ProjectStatus } from '@/lib/mock-data';
import { useToast } from './use-toast';

const DEFAULT_TASKS: Omit<ProjectTask, 'id'>[] = [
  { text: "Receber e analisar briefing do cliente", completed: false },
  { text: "Definir paleta de cores e identidade visual", completed: false },
  { text: "Desenvolver wireframe e estrutura do site", completed: false },
  { text: "Criar conteúdo de texto e selecionar imagens", completed: false },
  { text: "Desenvolver a primeira versão do site", completed: false },
  { text: "Enviar para aprovação do cliente", completed: false },
  { text: "Realizar ajustes e revisões necessárias", completed: false },
  { text: "Configurar domínio e hospedagem", completed: false },
  { text: "Publicar a versão final do site", completed: false },
];


type NewProjectData = Omit<Project, 'id' | 'status' | 'tasks' | 'createdAt'>;

interface ProjectsContextType {
  projects: Project[] | null;
  getProjectById: (id: string) => { data: Project | null, isLoading: boolean };
  getProjectsByClientId: (clientId: string) => Project[];
  addProject: (newProject: NewProjectData) => Promise<void>;
  updateProject: (id: string, updatedData: Partial<Omit<Project, 'id'>>) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  updateProjectStatus: (id: string, status: ProjectStatus) => Promise<void>;
  toggleTask: (projectId: string, taskId: number) => Promise<void>;
  isLoaded: boolean;
}

const ProjectsContext = createContext<ProjectsContextType | undefined>(undefined);

export function ProjectsProvider({ children }: { children: ReactNode }) {
  const firestore = useFirestore();
  const { toast } = useToast();

  const projectsQuery = firestore ? query(collection(firestore, 'projects'), orderBy('createdAt', 'desc')) : null;
  const { data: projects, isLoading: isLoaded } = useCollection<Project>(projectsQuery);

  const getProjectById = (id: string) => {
    const docRef = id && firestore ? doc(firestore, 'projects', id) : null;
    const { data, isLoading } = useDoc<Project>(docRef);
    return { data, isLoading };
  };
  
  const getProjectsByClientId = useCallback((clientId: string) => {
    return (projects || []).filter(project => project.clientId === clientId);
  }, [projects]);


  const addProject = async (projectData: NewProjectData) => {
    if (!firestore) return;
    const newProject: Omit<Project, 'id'> = {
      ...projectData,
      status: 'Briefing',
      tasks: DEFAULT_TASKS.map((task, index) => ({ ...task, id: index + 1, completed: false })),
      createdAt: new Date().toISOString(),
    };
    try {
      await addDoc(collection(firestore, 'projects'), newProject);
    } catch (error) {
      console.error("Failed to add project:", error);
      toast({ title: 'Erro ao adicionar projeto', variant: 'destructive' });
    }
  };

  const updateProject = async (id: string, updatedData: Partial<Omit<Project, 'id'>>) => {
    if (!firestore) return;
    const projectRef = doc(firestore, 'projects', id);
    try {
      await updateDoc(projectRef, updatedData);
    } catch (error) {
      console.error("Failed to update project:", error);
      toast({ title: 'Erro ao atualizar projeto', variant: 'destructive' });
    }
  };

  const deleteProject = async (id: string) => {
    if (!firestore) return;
    try {
      await deleteDoc(doc(firestore, 'projects', id));
    } catch (error) {
      console.error("Failed to delete project:", error);
      toast({ title: 'Erro ao excluir projeto', variant: 'destructive' });
    }
  };
  
  const updateProjectStatus = async (id: string, status: ProjectStatus) => {
    if (!firestore) return;
    const projectToUpdate = (projects || []).find(p => p.id === id);
    if (!projectToUpdate) return;
    
    const statusOrder: ProjectStatus[] = ['Briefing', 'Em Desenvolvimento', 'Aguardando Aprovação', 'Concluído'];
    const currentStatusIndex = statusOrder.indexOf(projectToUpdate.status);
    const newStatusIndex = statusOrder.indexOf(status);

    let updatedTasks = projectToUpdate.tasks;
    if (newStatusIndex < currentStatusIndex) {
        updatedTasks = projectToUpdate.tasks.map(task => ({ ...task, completed: false }));
    }

    try {
      await updateDoc(doc(firestore, 'projects', id), { status, tasks: updatedTasks });
    } catch (error) {
      console.error("Failed to update project status:", error);
      toast({ title: 'Erro ao mover projeto', variant: 'destructive' });
    }
  };
  
  const toggleTask = async (projectId: string, taskId: number) => {
    if (!firestore) return;
    const project = (projects || []).find(p => p.id === projectId);
    if (!project) return;

    const updatedTasks = project.tasks.map(task => 
        task.id === taskId ? { ...task, completed: !task.completed } : task
    );

    try {
      await updateDoc(doc(firestore, 'projects', projectId), { tasks: updatedTasks });
    } catch (error) {
      console.error("Failed to toggle task:", error);
      toast({ title: 'Erro ao atualizar tarefa', variant: 'destructive' });
    }
  };


  const value = { projects, getProjectById, getProjectsByClientId, addProject, updateProject, deleteProject, updateProjectStatus, toggleTask, isLoaded: !isLoaded };

  return (
    <ProjectsContext.Provider value={value}>
      {children}
    </ProjectsContext.Provider>
  );
}

export function useProjects() {
  const context = useContext(ProjectsContext);
  if (context === undefined) {
    throw new Error('useProjects must be used within a ProjectsProvider');
  }
  return context;
}
