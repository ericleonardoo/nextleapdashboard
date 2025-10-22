'use client';

import React, { createContext, useContext, useState, ReactNode, useCallback } from 'react';
import { useCollection, useDoc, useFirebase, useFirestore } from '@/firebase';
import { collection, doc, addDoc, deleteDoc, updateDoc, serverTimestamp, query, orderBy } from 'firebase/firestore';
import type { Client, Service } from '@/lib/mock-data';
import { subDays } from 'date-fns';
import { useToast } from './use-toast';

export type NewClientData = Omit<Client, 'id' | 'status' | 'subscriptionDate' | 'paymentDate' | 'services'>;

interface ClientsContextType {
  clients: Client[] | null;
  getClientById: (id: string) => { data: Client | null, isLoading: boolean };
  addClient: (newClient: NewClientData) => Promise<void>;
  deleteClient: (id: string, callback?: () => void) => Promise<void>;
  reactivateClient: (id: string) => Promise<void>;
  addServiceToClient: (clientId: string, service: Omit<Service, 'id' | 'date'>) => Promise<void>;
  isLoaded: boolean;
}

const ClientsContext = createContext<ClientsContextType | undefined>(undefined);

export function ClientsProvider({ children }: { children: ReactNode }) {
  const firestore = useFirestore();
  const { toast } = useToast();
  
  const clientsQuery = firestore ? query(collection(firestore, 'clients'), orderBy('subscriptionDate', 'desc')) : null;
  const { data: clients, isLoading: isLoaded } = useCollection<Client>(clientsQuery);
  
  const getClientById = (id: string) => {
    const docRef = id && firestore ? doc(firestore, 'clients', id) : null;
    const { data, isLoading } = useDoc<Client>(docRef);
    return { data, isLoading };
  };
  
  const addClient = async (newClient: NewClientData) => {
    if (!firestore) return;
    
    const now = new Date();
    let clientData: Omit<Client, 'id'>;
    
    const initialService: Omit<Service, 'id'> = {
        description: newClient.productType === 'Assinatura' ? `Assinatura Plano ${newClient.plan}` : 'Criação de Site Único',
        price: 0,
        date: now.toISOString(),
        version: "1.0.0"
    };

    if (newClient.productType === 'Assinatura') {
        const getPlanPrice = (plan: 'Básico' | 'VIP') => plan === 'Básico' ? 50 : 100;
        let nextPaymentDate: Date;
        const basePrice = getPlanPrice(newClient.plan!);

        if (newClient.paymentType === 'Anual') {
            nextPaymentDate = new Date(new Date(now).setFullYear(now.getFullYear() + 1));
            initialService.price = basePrice * 12 * 0.9;
        } else if (newClient.paymentType === 'Trimestral') {
            nextPaymentDate = new Date(new Date(now).setMonth(now.getMonth() + 3));
            initialService.price = basePrice * 3 * 0.95;
        } else { // Mensal
            nextPaymentDate = new Date(new Date(now).setMonth(now.getMonth() + 1));
            initialService.price = basePrice;
        }

        clientData = {
            ...newClient,
            websiteUrl: newClient.websiteUrl || '',
            status: "Ativo",
            subscriptionDate: now.toISOString(),
            paymentDate: nextPaymentDate.toISOString(),
            services: [initialService as Service],
        };
    } else { // Site Único
        initialService.price = newClient.price || 0;
        clientData = {
            ...newClient,
            websiteUrl: newClient.websiteUrl || '',
            status: "Pago",
            subscriptionDate: now.toISOString(),
            paymentDate: now.toISOString(),
            services: [initialService as Service],
        };
    }

    try {
        await addDoc(collection(firestore, 'clients'), clientData);
    } catch (error) {
        console.error("Failed to add client to Firestore", error);
        toast({ title: 'Erro ao adicionar cliente', variant: 'destructive' });
    }
  };

  const deleteClient = async (id: string, callback?: () => void) => {
    if (!firestore) return;
    try {
        await deleteDoc(doc(firestore, 'clients', id));
        if (callback) callback();
    } catch (error) {
        console.error("Failed to delete client from Firestore", error);
        toast({ title: 'Erro ao excluir cliente', variant: 'destructive' });
    }
  };
  
  const reactivateClient = async (id: string) => {
    if (!firestore) return;

    const clientRef = doc(firestore, 'clients', id);
    const clientSnapshot = getClientById(id);

    if (clientSnapshot.data && clientSnapshot.data.productType === 'Assinatura') {
        const client = clientSnapshot.data;
        const now = new Date();
        let nextPaymentDate: Date;

        if (client.paymentType === 'Anual') {
          nextPaymentDate = new Date(new Date(now).setFullYear(now.getFullYear() + 1));
        } else if (client.paymentType === 'Trimestral') {
          nextPaymentDate = new Date(new Date(now).setMonth(now.getMonth() + 3));
        } else {
          nextPaymentDate = new Date(new Date(now).setMonth(now.getMonth() + 1));
        }
        
        try {
            await updateDoc(clientRef, {
                status: 'Ativo',
                paymentDate: nextPaymentDate.toISOString()
            });
        } catch (error) {
            console.error("Failed to reactivate client in Firestore", error);
            toast({ title: 'Erro ao reativar cliente', variant: 'destructive' });
        }
    }
  };
  
  const addServiceToClient = async (clientId: string, service: Omit<Service, 'id' | 'date'>) => {
    if (!firestore) return;

    const clientRef = doc(firestore, 'clients', clientId);
    const clientSnapshot = getClientById(clientId);

    if (clientSnapshot.data) {
        const client = clientSnapshot.data;
        const newService: Service = {
          ...service,
          id: client.services ? client.services.length + 1 : 1,
          date: new Date().toISOString(),
        };

        const updatedServices = [...(client.services || []), newService];

        try {
            await updateDoc(clientRef, {
                services: updatedServices
            });
        } catch (error) {
            console.error("Failed to add service to client in Firestore", error);
            toast({ title: 'Erro ao adicionar serviço', variant: 'destructive' });
        }
    }
  };

  const value = { clients, getClientById, addClient, deleteClient, reactivateClient, addServiceToClient, isLoaded: !isLoaded };

  return (
    <ClientsContext.Provider value={value}>
      {children}
    </ClientsContext.Provider>
  );
}

export function useClients() {
  const context = useContext(ClientsContext);
  if (context === undefined) {
    throw new Error('useClients must be used within a ClientsProvider');
  }
  return context;
}
