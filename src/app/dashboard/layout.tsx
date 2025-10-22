'use client';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Bell, Home, LogOut, Menu, Search, Settings, Users, ArrowUp, ArrowDown, DollarSign, Package } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { NextLeapLogo } from "@/components/icons";
import { ClientsProvider } from "@/hooks/use-clients";
import { ExpensesProvider } from "@/hooks/use-expenses";
import { ProjectsProvider } from "@/hooks/use-projects";
import { FirebaseClientProvider, useAuth, useUser } from "@/firebase";
import { useEffect } from "react";
import { signOut } from "firebase/auth";

function AuthGuard({ children }: { children: React.ReactNode }) {
    const { user, loading } = useUser();
    const router = useRouter();

    useEffect(() => {
        if (!loading && !user) {
            router.replace('/');
        }
    }, [user, loading, router]);

    if (loading || !user) {
        return (
            <div className="flex h-screen w-full items-center justify-center bg-background">
                <NextLeapLogo className="h-24 w-24 animate-pulse text-primary" />
            </div>
        );
    }

    return <>{children}</>;
}


export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const auth = useAuth();
    const { user } = useUser();
    const router = useRouter();

    const handleLogout = async () => {
        if (auth) {
            await signOut(auth);
            router.push('/');
        }
    };

    const navItems = [
        { href: "/dashboard", icon: Home, label: "Dashboard" },
        { href: "/dashboard/clients", icon: Users, label: "Clientes" },
        { href: "/dashboard/projects", icon: Package, label: "Projetos" },
        { href: "/dashboard/expenses", icon: DollarSign, label: "Despesas" },
        { href: "/dashboard/settings", icon: Settings, label: "Configurações" },
    ];

    const SidebarContent = () => (
        <div className="flex h-full flex-col">
            <div className="flex h-16 items-center border-b border-border/50 px-6">
                <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
                    <NextLeapLogo className="h-6 w-6" />
                    <span>NextLeap</span>
                </Link>
            </div>
            <nav className="flex-1 space-y-2 p-4">
                {navItems.map((item) => (
                    <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary hover:bg-accent/50 ${pathname.startsWith(item.href) && item.href !== '/dashboard' || pathname === item.href ? 'bg-accent/70 text-primary font-bold' : ''}`}
                    >
                        <item.icon className="h-4 w-4" />
                        {item.label}
                    </Link>
                ))}
            </nav>
        </div>
    );
    
    return (
      <FirebaseClientProvider>
        <AuthGuard>
          <ClientsProvider>
            <ExpensesProvider>
              <ProjectsProvider>
                <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
                    <div className="hidden border-r bg-card/60 backdrop-blur-xl md:block">
                        <SidebarContent />
                    </div>
                    <div className="flex flex-col">
                        <header className="flex h-16 items-center gap-4 border-b bg-background/80 backdrop-blur-lg px-4 lg:px-6 sticky top-0 z-30">
                            <Sheet>
                                <SheetTrigger asChild>
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        className="shrink-0 md:hidden"
                                    >
                                        <Menu className="h-5 w-5" />
                                        <span className="sr-only">Toggle navigation menu</span>
                                    </Button>
                                </SheetTrigger>
                                <SheetContent side="left" className="flex flex-col p-0 glass-card border-r">
                                   <SidebarContent />
                                </SheetContent>
                            </Sheet>
                            <div className="w-full flex-1">
                                <form>
                                    <div className="relative">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                        <Input
                                            type="search"
                                            placeholder="Pesquisar..."
                                            className="w-full appearance-none bg-secondary pl-9 md:w-2/3 lg:w-1/3"
                                        />
                                    </div>
                                </form>
                            </div>
                            <Button variant="ghost" size="icon" className="rounded-full">
                                <Bell className="h-5 w-5" />
                                <span className="sr-only">Toggle notifications</span>
                            </Button>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" className="rounded-full">
                                        <Avatar className="h-8 w-8">
                                            <AvatarImage src={user?.photoURL || ''} />
                                            <AvatarFallback>{user?.displayName?.charAt(0) || 'U'}</AvatarFallback>
                                        </Avatar>
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuLabel>{user?.displayName || 'Minha Conta'}</DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuGroup>
                                        <DropdownMenuItem>Perfil</DropdownMenuItem>
                                        <DropdownMenuItem>Faturamento</DropdownMenuItem>
                                        <DropdownMenuItem>Configurações</DropdownMenuItem>
                                    </DropdownMenuGroup>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onClick={handleLogout}>
                                        <LogOut className="mr-2 h-4 w-4" />
                                        <span>Sair</span>
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </header>
                        <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6">
                           {children}
                        </main>
                    </div>
                </div>
              </ProjectsProvider>
            </ExpensesProvider>
          </ClientsProvider>
        </AuthGuard>
      </FirebaseClientProvider>
    )
}
