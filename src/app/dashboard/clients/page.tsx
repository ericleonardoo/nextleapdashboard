'use client';
import { ClientsSection } from "@/components/dashboard/clients-section";
import { useClients } from '@/hooks/use-clients';

export default function ClientsPage() {
  const { clients, addClient, isLoaded } = useClients();
  
  if (!isLoaded) {
    return <div className="flex items-center justify-center h-full">Carregando...</div>
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      <ClientsSection clients={clients || []} onAddClient={addClient} />
    </div>
  );
}
