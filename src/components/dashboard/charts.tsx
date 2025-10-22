'use client';

import { Bar, BarChart, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid, Cell, Legend } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { subscriptionGrowthData as initialSubscriptionGrowthData, monthlyPaymentsData as initialMonthlyPaymentsData, planDistributionData as initialPlanDistributionData, type Client } from "@/lib/mock-data";
import { DateRange } from "react-day-picker";
import { eachMonthOfInterval, format, isWithinInterval } from "date-fns";
import { ptBR } from "date-fns/locale";


const getRevenueForPeriod = (clients: Client[], dateRange: { from: Date, to: Date }) => {
  let totalRevenue = 0;
  clients.forEach(client => {
    client.services?.forEach(service => {
      const serviceDate = new Date(service.date);
      if (isWithinInterval(serviceDate, dateRange)) {
        totalRevenue += service.price;
      }
    });
  });
  return totalRevenue;
}

function SubscriptionChart({ clients, dateRange }: { clients: Client[], dateRange?: DateRange }) {
  const data = dateRange?.from && dateRange.to
    ? eachMonthOfInterval({ start: dateRange.from, end: dateRange.to }).map(month => ({
        month: format(month, 'MMM', { locale: ptBR }),
        subscriptions: 0
      }))
    : initialSubscriptionGrowthData.map(d => ({ ...d }));

  const clientsToProcess = dateRange?.from && dateRange.to 
    ? clients.filter(c => isWithinInterval(new Date(c.subscriptionDate), { start: dateRange.from!, end: dateRange.to! }))
    : clients;

  clientsToProcess.forEach(client => {
    const monthStr = format(new Date(client.subscriptionDate), 'MMM', { locale: ptBR });
    const monthData = data.find(d => d.month.toLowerCase() === monthStr.toLowerCase());
    if (monthData) {
      monthData.subscriptions++;
    }
  });

  return (
    <Card className="lg:col-span-2 glass-card animate-in fade-in-0 slide-in-from-bottom-5 duration-500" style={{ animationDelay: '500ms', animationFillMode: 'backwards' }}>
      <CardHeader>
        <CardTitle>Crescimento de Clientes</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
            <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
            <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }} />
            <Line type="monotone" dataKey="subscriptions" name="Novos Clientes" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 4, fill: "hsl(var(--primary))" }} activeDot={{ r: 8 }} />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

function RevenueChart({ clients, dateRange }: { clients: Client[], dateRange?: DateRange }) {
  const data = dateRange?.from && dateRange.to
    ? eachMonthOfInterval({ start: dateRange.from, end: dateRange.to }).map(month => ({
        month: format(month, 'MMM', { locale: ptBR }),
        revenue: 0,
        startOfMonth: new Date(month.getFullYear(), month.getMonth(), 1),
        endOfMonth: new Date(month.getFullYear(), month.getMonth() + 1, 0)
      }))
    : initialMonthlyPaymentsData.map(d => ({ ...d, revenue: 0 }));

  if (dateRange?.from && dateRange.to) {
      data.forEach(monthData => {
          monthData.revenue = getRevenueForPeriod(clients, { from: monthData.startOfMonth, to: monthData.endOfMonth });
      });
  } else {
      clients.forEach(client => {
          const clientSubDate = new Date(client.subscriptionDate);
          const monthStr = format(clientSubDate, 'MMM', { locale: ptBR });
          const monthData = data.find(d => d.month.toLowerCase() === monthStr.toLowerCase());
          if (monthData) {
              monthData.revenue += client.services?.reduce((sum, s) => {
                  const serviceDate = new Date(s.date);
                  if (serviceDate.getFullYear() === clientSubDate.getFullYear() && serviceDate.getMonth() === clientSubDate.getMonth()) {
                      return sum + s.price;
                  }
                  return sum;
              }, 0) || 0;
          }
      });
  }

  return (
    <Card className="glass-card animate-in fade-in-0 slide-in-from-bottom-5 duration-500" style={{ animationDelay: '600ms', animationFillMode: 'backwards' }}>
      <CardHeader>
        <CardTitle>Receita no Período</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
            <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickFormatter={(value) => `R$${Number(value) / 1000}k`} />
            <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }} formatter={(value) => [`R$ ${Number(value).toLocaleString('pt-BR')}`, 'Receita']}/>
            <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

function PlanDistributionChart({ clients, dateRange }: { clients: Client[], dateRange?: DateRange }) {
    const planDistributionData = initialPlanDistributionData.map(d => ({...d, value: 0}));

    const clientsToProcess = dateRange?.from && dateRange.to 
      ? clients.filter(c => isWithinInterval(new Date(c.subscriptionDate), { start: dateRange.from!, end: dateRange.to! }))
      : clients;

    clientsToProcess.forEach(client => {
      let planIndex = -1;
      if (client.productType === 'Site Único') {
        planIndex = planDistributionData.findIndex(p => p.name === 'Site Único');
      } else if (client.plan) {
        planIndex = planDistributionData.findIndex(p => p.name === client.plan);
      }
      
      if (planIndex !== -1) {
        planDistributionData[planIndex].value++;
      }
    });

    return (
      <Card className="glass-card animate-in fade-in-0 slide-in-from-bottom-5 duration-500" style={{ animationDelay: '700ms', animationFillMode: 'backwards' }}>
        <CardHeader>
          <CardTitle>Distribuição por Produtos</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }} />
              <Pie data={planDistributionData.filter(p => p.value > 0)} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} labelLine={false} label={({ cx, cy, midAngle, innerRadius, outerRadius, percent, index }) => {
                const RADIAN = Math.PI / 180;
                const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
                const x = cx + radius * Math.cos(-midAngle * RADIAN);
                const y = cy + radius * Math.sin(-midAngle * RADIAN);
                return (
                  <text x={x} y={y} fill="white" textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central">
                    {`${(percent * 100).toFixed(0)}%`}
                  </text>
                );
              }}>
                {planDistributionData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Pie>
              <Legend iconSize={10} />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    );
  }

export function ChartsGrid({ clients, dateRange }: { clients: Client[], dateRange?: DateRange }) {
    return (
        <div className="grid gap-4 md:gap-8 lg:grid-cols-2 xl:grid-cols-3">
            <SubscriptionChart clients={clients} dateRange={dateRange} />
            <RevenueChart clients={clients} dateRange={dateRange} />
            <PlanDistributionChart clients={clients} dateRange={dateRange} />
        </div>
    )
}
