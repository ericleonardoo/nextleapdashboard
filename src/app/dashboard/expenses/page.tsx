'use client';
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuCheckboxItem, DropdownMenuLabel, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { MoreHorizontal, PlusCircle, Trash2, Edit, ListFilter, Search, Wallet, TrendingUp, Calendar, Hash, ArrowDown, ArrowUp, ChevronLeft, ChevronRight, FileDown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format, parseISO, startOfMonth, endOfMonth, isWithinInterval, subMonths } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useExpenses } from "@/hooks/use-expenses";
import type { Expense, ExpenseType } from "@/hooks/use-expenses";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from "recharts";
import { eachMonthOfInterval } from "date-fns";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import type { DropdownMenuCheckboxItemProps } from "@radix-ui/react-dropdown-menu";
import { AnimatedCounter } from "@/components/animated-counter";
import { cn } from "@/lib/utils";

type Checked = DropdownMenuCheckboxItemProps["checked"];

const formatDate = (dateString: string) => {
    try {
        const date = parseISO(dateString);
        return format(date, "dd/MM/yyyy", { locale: ptBR });
    } catch (error) {
        return "Data inválida";
    }
};

const expenseSchema = z.object({
  description: z.string().min(1, "A descrição é obrigatória."),
  amount: z.coerce.number({ invalid_type_error: "O valor deve ser um número." }).min(0.01, "O valor deve ser maior que zero."),
  type: z.enum(["Comum", "Fixo", "Mensal", "Anual"]),
});

type ExpenseFormData = z.infer<typeof expenseSchema>;

const calculatePercentageChange = (current: number, previous: number) => {
    if (previous === 0) {
      return current > 0 ? 100 : 0;
    }
    return ((current - previous) / previous) * 100;
};


export default function ExpensesPage() {
  const { expenses, addExpense, editExpense, deleteExpense, isLoaded } = useExpenses();
  const { toast } = useToast();
  const [isFormOpen, setFormOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [showComum, setShowComum] = useState<Checked>(true);
  const [showFixo, setShowFixo] = useState<Checked>(true);
  const [showMensal, setShowMensal] = useState<Checked>(true);
  const [showAnual, setShowAnual] = useState<Checked>(true);
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;


  const form = useForm<ExpenseFormData>({
    resolver: zodResolver(expenseSchema),
  });

  const handleOpenForm = (expense?: Expense) => {
    if (expense) {
      setEditingExpense(expense);
      form.reset({
        description: expense.description,
        amount: expense.amount,
        type: expense.type,
      });
    } else {
      setEditingExpense(null);
      form.reset({ description: "", amount: 0, type: "Comum" });
    }
    setFormOpen(true);
  };

  const handleFormSubmit = async (data: ExpenseFormData) => {
    if (editingExpense) {
      await editExpense({ ...editingExpense, ...data });
      toast({ title: "Despesa atualizada!", description: "A despesa foi editada com sucesso." });
    } else {
      await addExpense(data);
      toast({ title: "Despesa adicionada!", description: "A nova despesa foi registrada." });
    }
    setFormOpen(false);
    setEditingExpense(null);
  };

  const handleDelete = async (id: string) => {
    await deleteExpense(id);
    toast({ title: "Despesa excluída!", variant: "destructive" });
  };
  
  const getTypeVariant = (type: Expense['type']) => {
    switch (type) {
      case "Fixo": return "default";
      case "Mensal": return "secondary";
      case "Anual": return "outline";
      default: return "secondary";
    }
  };

  const currentExpenses = expenses || [];

  const filteredExpenses = currentExpenses
    .filter(expense => {
      if (!showComum && expense.type === 'Comum') return false;
      if (!showFixo && expense.type === 'Fixo') return false;
      if (!showMensal && expense.type === 'Mensal') return false;
      if (!showAnual && expense.type === 'Anual') return false;
      return true;
    })
    .filter(expense =>
      expense.description.toLowerCase().includes(searchTerm.toLowerCase())
    );

  const handleExport = () => {
    const csvHeader = "ID,Descrição,Valor,Tipo,Data\n";
    const csvRows = filteredExpenses.map(e => 
        `${e.id},"${e.description.replace(/"/g, '""')}",${e.amount},${e.type},${formatDate(e.date)}`
    ).join("\n");

    const csvContent = csvHeader + csvRows;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    if (link.href) {
        URL.revokeObjectURL(link.href);
    }
    link.href = URL.createObjectURL(blob);
    link.download = "despesas.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({ title: "Exportação Concluída!", description: "O arquivo de despesas foi baixado." });
  };


  const monthlyExpensesData = eachMonthOfInterval({
    start: startOfMonth(currentExpenses.length > 0 ? new Date(Math.min(...currentExpenses.map(e => new Date(e.date).getTime()))) : new Date()),
    end: endOfMonth(new Date())
  }).map(month => {
    const monthStr = format(month, 'MMM', { locale: ptBR });
    const total = currentExpenses
      .filter(e => format(parseISO(e.date), 'MMM', { locale: ptBR }) === monthStr)
      .reduce((sum, e) => sum + e.amount, 0);
    return { month: monthStr.charAt(0).toUpperCase() + monthStr.slice(1), total };
  });

  const now = new Date();
  const startOfCurrentMonth = startOfMonth(now);
  const endOfCurrentMonth = endOfMonth(now);
  const startOfLastMonth = startOfMonth(subMonths(now, 1));
  const endOfLastMonth = endOfMonth(subMonths(now, 1));

  const expensesThisMonth = currentExpenses.filter(e => isWithinInterval(new Date(e.date), { start: startOfCurrentMonth, end: endOfCurrentMonth }));
  const expensesLastMonth = currentExpenses.filter(e => isWithinInterval(new Date(e.date), { start: startOfLastMonth, end: endOfLastMonth }));

  const totalSpentThisMonth = expensesThisMonth.reduce((sum, e) => sum + e.amount, 0);
  const totalSpentLastMonth = expensesLastMonth.reduce((sum, e) => sum + e.amount, 0);
  const spendingChange = calculatePercentageChange(totalSpentThisMonth, totalSpentLastMonth);

  const monthlyFixedCost = currentExpenses.reduce((sum, e) => {
      if (e.type === 'Fixo' || e.type === 'Mensal') return sum + e.amount;
      if (e.type === 'Anual') return sum + e.amount / 12;
      return sum;
  }, 0);

  const stats = [
      {
        title: "Gasto Total no Mês",
        value: totalSpentThisMonth,
        icon: Wallet,
        isCurrency: true,
        change: spendingChange,
        description: "em relação ao mês anterior"
      },
      {
        title: "Custo Fixo Mensal",
        value: monthlyFixedCost,
        icon: TrendingUp,
        isCurrency: true,
        description: "Despesas recorrentes (Fixas, Mensais e Anuais)"
      },
      {
        title: "Despesas no Mês",
        value: expensesThisMonth.length,
        icon: Hash,
        description: "Total de despesas registradas este mês"
      },
      {
        title: "Gasto Mês Anterior",
        value: totalSpentLastMonth,
        icon: Calendar,
        isCurrency: true,
        description: `Total gasto em ${format(startOfLastMonth, 'MMMM', { locale: ptBR })}`
      }
  ];

  const totalPages = Math.ceil(filteredExpenses.length / ITEMS_PER_PAGE);
  const paginatedExpenses = filteredExpenses
    .sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);
  
  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  }

  if (!isLoaded) {
    return <div className="flex items-center justify-center h-full">Carregando...</div>;
  }

  return (
    <div className="flex flex-1 flex-col gap-6 animate-in fade-in-0 slide-in-from-bottom-5 duration-500">
      <div className="grid gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-4">
        {stats.map((stat, index) => (
          <Card key={stat.title} className="glass-card" style={{ animationDelay: `${index * 100}ms`}}>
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
                  stat.change > 0 ? "text-red-400" : stat.change < 0 ? "text-green-400" : ""
                )}>
                  {stat.change > 0 ? <ArrowUp className="h-4 w-4" /> : stat.change < 0 ? <ArrowDown className="h-4 w-4" /> : null}
                  {stat.change.toFixed(2)}% {stat.description}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">{stat.description}</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>


      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card className="glass-card">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Gerenciador de Despesas</CardTitle>
                  <CardDescription>Adicione, edite e controle todas as suas despesas.</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                    <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                          type="search"
                          placeholder="Buscar por descrição..."
                          className="pl-8 sm:w-[200px] lg:w-[250px] bg-secondary"
                          value={searchTerm}
                          onChange={(e) => {
                            setSearchTerm(e.target.value);
                            setCurrentPage(1);
                          }}
                        />
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm" className="h-9 gap-1">
                          <ListFilter className="h-3.5 w-3.5" />
                          <span className="sr-only sm:not-sr-only">Filtro</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Filtrar por tipo</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuCheckboxItem checked={showComum} onCheckedChange={c => {setShowComum(c); setCurrentPage(1);}}>Comum</DropdownMenuCheckboxItem>
                        <DropdownMenuCheckboxItem checked={showFixo} onCheckedChange={c => {setShowFixo(c); setCurrentPage(1);}}>Fixo</DropdownMenuCheckboxItem>
                        <DropdownMenuCheckboxItem checked={showMensal} onCheckedChange={c => {setShowMensal(c); setCurrentPage(1);}}>Mensal</DropdownMenuCheckboxItem>
                        <DropdownMenuCheckboxItem checked={showAnual} onCheckedChange={c => {setShowAnual(c); setCurrentPage(1);}}>Anual</DropdownMenuCheckboxItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    
                    <Button variant="outline" size="sm" className="h-9 gap-1" onClick={handleExport}>
                        <FileDown className="h-3.5 w-3.5" />
                        <span className="sr-only sm:not-sr-only">Exportar</span>
                    </Button>

                    <Dialog open={isFormOpen} onOpenChange={setFormOpen}>
                      <DialogTrigger asChild>
                        <Button size="sm" onClick={() => handleOpenForm()}>
                          <PlusCircle className="mr-2 h-4 w-4" />
                          Adicionar Despesa
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="glass-card">
                        <DialogHeader>
                          <DialogTitle>{editingExpense ? "Editar Despesa" : "Adicionar Nova Despesa"}</DialogTitle>
                        </DialogHeader>
                        <Form {...form}>
                          <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4 py-4">
                            <FormField
                              control={form.control}
                              name="description"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Descrição</FormLabel>
                                  <FormControl><Input placeholder="Ex: Assinatura de software" {...field} className="bg-secondary" /></FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <div className="grid grid-cols-2 gap-4">
                              <FormField
                                control={form.control}
                                name="amount"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Valor</FormLabel>
                                    <FormControl>
                                      <div className="relative">
                                        <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">R$</span>
                                        <Input type="number" step="0.01" placeholder="150,00" {...field} className="bg-secondary pl-8" />
                                      </div>
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                              <FormField
                                control={form.control}
                                name="type"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Tipo</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                      <FormControl>
                                        <SelectTrigger className="bg-secondary">
                                          <SelectValue placeholder="Selecione o tipo" />
                                        </SelectTrigger>
                                      </FormControl>
                                      <SelectContent>
                                        <SelectItem value="Comum">Comum</SelectItem>
                                        <SelectItem value="Fixo">Fixo</SelectItem>
                                        <SelectItem value="Mensal">Mensal</SelectItem>
                                        <SelectItem value="Anual">Anual</SelectItem>
                                      </SelectContent>
                                    </Select>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            </div>
                            <Button type="submit" className="w-full">{editingExpense ? "Salvar Alterações" : "Adicionar Despesa"}</Button>
                          </form>
                        </Form>
                      </DialogContent>
                    </Dialog>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Descrição</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Data</TableHead>
                      <TableHead className="text-right">Valor</TableHead>
                      <TableHead className="w-[50px]">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedExpenses.length > 0 ? (
                      paginatedExpenses.map((expense) => (
                        <TableRow key={expense.id}>
                          <TableCell className="font-medium">{expense.description}</TableCell>
                          <TableCell><Badge variant={getTypeVariant(expense.type)}>{expense.type}</Badge></TableCell>
                          <TableCell>{formatDate(expense.date)}</TableCell>
                          <TableCell className="text-right">R$ {expense.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" className="h-8 w-8 p-0">
                                  <span className="sr-only">Abrir menu</span>
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <div className="relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50">
                                        <Edit className="h-4 w-4" />
                                        <span>Editar</span>
                                    </div>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Você deseja editar esta despesa?</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        Ao confirmar, o formulário de edição será aberto.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                      <AlertDialogAction onClick={() => handleOpenForm(expense)}>Confirmar</AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <div className="relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 text-red-500 hover:bg-red-900/20">
                                            <Trash2 className="h-4 w-4" />
                                            <span>Excluir</span>
                                        </div>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                        <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            Essa ação não pode ser desfeita e irá excluir a despesa permanentemente.
                                        </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => handleDelete(expense.id)} className="bg-red-600 hover:bg-red-700">Confirmar</AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center h-24">
                          {searchTerm || (!showComum || !showFixo || !showMensal || !showAnual) 
                            ? "Nenhuma despesa encontrada com os filtros aplicados."
                            : "Nenhuma despesa registrada."
                          }
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
              {totalPages > 1 && (
                  <div className="flex items-center justify-end space-x-2 py-4">
                    <div className="text-sm text-muted-foreground">
                        Página {currentPage} de {totalPages}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Anterior
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage === totalPages}
                    >
                      Próximo
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
              )}
            </CardContent>
          </Card>
        </div>
        <div className="lg:col-span-1">
            <Card className="glass-card">
                <CardHeader>
                    <CardTitle>Gastos Mensais</CardTitle>
                    <CardDescription>Visualize o total de gastos de cada mês.</CardDescription>
                </CardHeader>
                <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={monthlyExpensesData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                        <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickFormatter={(value) => `R$${value}`} />
                        <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }} formatter={(value) => [`R$ ${Number(value).toLocaleString('pt-BR')}`, 'Total Gasto']}/>
                        <Bar dataKey="total" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
        </div>
      </div>
    </div>
  );
}
