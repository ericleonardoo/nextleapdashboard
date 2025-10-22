"use client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, Users, CreditCard, UserPlus, ArrowUp, ArrowDown } from "lucide-react";
import { AnimatedCounter } from "@/components/animated-counter";
import type { Client } from "@/lib/mock-data";
import { DateRange } from "react-day-picker";
import { isWithinInterval, subDays, differenceInDays } from "date-fns";
import { cn } from "@/lib/utils";

const getRevenueForPeriod = (clients: Client[], dateRange: DateRange) => {
  if (!dateRange.from || !dateRange.to) return 0;
  
  let totalRevenue = 0;
  clients.forEach(client => {
    client.services?.forEach(service => {
      const serviceDate = new Date(service.date);
      if (isWithinInterval(serviceDate, { start: dateRange.from!, end: dateRange.to! })) {
        totalRevenue += service.price;
      }
    });
  });
  return totalRevenue;
}

const calculatePercentageChange = (current: number, previous: number) => {
    if (previous === 0) {
      return current > 0 ? 100 : 0;
    }
    return ((current - previous) / previous) * 100;
};


export function StatCards({ clients, dateRange }: { clients: Client[], dateRange?: DateRange }) {
  
  const today = new Date();
  const fromDate = dateRange?.from ?? subDays(today, 29);
  const toDate = dateRange?.to ?? today;

  const currentPeriodRange = { from: fromDate, to: toDate };

  const filteredClients = clients.filter(c => {
      const subDate = new Date(c.subscriptionDate);
      return isWithinInterval(subDate, { start: fromDate, end: toDate });
  });

  const periodDuration = differenceInDays(toDate, fromDate);
  const previousPeriodStartDate = subDays(fromDate, periodDuration + 1);
  const previousPeriodEndDate = subDays(toDate, periodDuration + 1);
  const previousPeriodRange = { from: previousPeriodStartDate, to: previousPeriodEndDate };
  
  const previousPeriodClients = clients.filter(c => {
    const subDate = new Date(c.subscriptionDate);
    return isWithinInterval(subDate, { start: previousPeriodStartDate, end: previousPeriodEndDate });
  });

  const activeClients = clients.filter(c => c.status === 'Ativo' || c.status === 'Pago').length;
  
  const totalRevenue = getRevenueForPeriod(clients, currentPeriodRange);
  const previousTotalRevenue = getRevenueForPeriod(clients, previousPeriodRange);
  const revenueChange = calculatePercentageChange(totalRevenue, previousTotalRevenue);

  const pendingClients = clients.filter(c => c.status === 'Pendente').length;
  
  const newClientsThisPeriod = filteredClients.length;
  const newClientsPreviousPeriod = previousPeriodClients.length;
  const newClientsChange = calculatePercentageChange(newClientsThisPeriod, newClientsPreviousPeriod);


  const stats = [
    {
      title: "Total de Clientes",
      value: activeClients,
      icon: Users,
      description: "Clientes ativos e com sites pagos.",
      delay: 100,
    },
    {
      title: `Receita (${dateRange?.from ? "Período" : "Mês Atual"})`,
      value: totalRevenue,
      isCurrency: true,
      icon: DollarSign,
      change: dateRange?.from ? revenueChange : undefined,
      delay: 200,
    },
    {
      title: "Assinaturas Pendentes",
      value: pendingClients,
      icon: CreditCard,
      description: "Clientes aguardando pagamento.",
      delay: 300,
    },
    {
      title: `Novos Clientes (${dateRange?.from ? "Período" : "Mês Atual"})`,
      value: newClientsThisPeriod,
      icon: UserPlus,
      change: dateRange?.from ? newClientsChange : undefined,
      delay: 400,
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-4">
      {stats.map((stat) => (
        <Card
          key={stat.title}
          className="glass-card animate-in fade-in-0 slide-in-from-bottom-5 duration-500"
          style={{ animationDelay: `${stat.delay}ms`, animationFillMode: 'backwards' }}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">{stat.title}</CardTitle>
            <stat.icon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stat.isCurrency && "R$ "}
              <AnimatedCounter value={stat.value} />
            </div>
            {stat.change !== undefined ? (
              <p className={cn(
                "text-xs text-muted-foreground flex items-center gap-1",
                stat.change > 0 ? "text-green-400" : stat.change < 0 ? "text-red-400" : ""
              )}>
                {stat.change > 0 ? <ArrowUp className="h-4 w-4" /> : stat.change < 0 ? <ArrowDown className="h-4 w-4" /> : null}
                {stat.change.toFixed(2)}% em relação ao período anterior
              </p>
            ) : (
              stat.description && <p className="text-xs text-muted-foreground">{stat.description}</p>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
