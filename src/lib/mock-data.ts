export type ProductType = 'Assinatura' | 'Site Único';

export type Service = {
  id: number;
  description: string;
  price: number;
  date: string;
  version?: string;
};

export type Client = {
  id: string; // Changed to string for Firestore
  name: string;
  email: string;
  phone?: string;
  websiteName?: string;
  websiteUrl?: string;
  productType: ProductType;
  plan?: 'Básico' | 'VIP'; // Optional: only for subscriptions
  paymentType?: 'Mensal' | 'Trimestral' | 'Anual'; // Optional: only for subscriptions
  price?: number; // Optional: only for one-time payment
  notes?: string;
  status: 'Ativo' | 'Pendente' | 'Cancelado' | 'Pago';
  subscriptionDate: string;
  paymentDate: string;
  services?: Service[];
};

export type ProjectStatus = 'Briefing' | 'Em Desenvolvimento' | 'Aguardando Aprovação' | 'Concluído';

export type ProjectTask = {
    id: number;
    text: string;
    completed: boolean;
};

export type Project = {
    id: string; // Changed to string for Firestore
    name: string;
    clientId: string; // Changed to string for Firestore
    status: ProjectStatus;
    briefing: string;
    tasks: ProjectTask[];
    deadline?: string;
    createdAt: string;
};

// These arrays are now just for initial data structure reference
// and will not be used as the data source.
export const clients: Client[] = [];
export const projects: Project[] = [];


export const subscriptionGrowthData = [
  { month: "Jan", subscriptions: 0 },
  { month: "Fev", subscriptions: 0 },
  { month: "Mar", subscriptions: 0 },
  { month: "Abr", subscriptions: 0 },
  { month: "Mai", subscriptions: 0 },
  { month: "Jun", subscriptions: 0 },
  { month: "Jul", subscriptions: 0 },
  { month: "Ago", subscriptions: 0 },
  { month: "Set", subscriptions: 0 },
  { month: "Out", subscriptions: 0 },
  { month: "Nov", subscriptions: 0 },
  { month: "Dez", subscriptions: 0 },
];

export const monthlyPaymentsData = [
  { month: "Jan", revenue: 0 },
  { month: "Fev", revenue: 0 },
  { month: "Mar", revenue: 0 },
  { month: "Abr", revenue: 0 },
  { month: "Mai", revenue: 0 },
  { month: "Jun", revenue: 0 },
  { month: "Jul", revenue: 0 },
  { month: "Ago", revenue: 0 },
  { month: "Set", revenue: 0 },
  { month: "Out", revenue: 0 },
  { month: "Nov", revenue: 0 },
  { month: "Dez", revenue: 0 },
];

export const planDistributionData = [
  { name: "Básico", value: 0, fill: "hsl(var(--chart-2))" },
  { name: "VIP", value: 0, fill: "hsl(var(--chart-1))" },
  { name: "Site Único", value: 0, fill: "hsl(var(--chart-3))" },
];
