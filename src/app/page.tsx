'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { NextLeapLogo } from '@/components/icons';
import { cn } from '@/lib/utils';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { FirebaseClientProvider, useAuth, useUser } from '@/firebase';
import { Mail, Lock } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';

function LoginContent() {
  const { user, loading } = useUser();
  const auth = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [isMounted, setIsMounted] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    if (!loading && user) {
      router.replace('/dashboard');
    }
  }, [user, loading, router]);


  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!auth || isSubmitting) return;
    setIsSubmitting(true);
    
    try {
      await signInWithEmailAndPassword(auth, email, password);
      router.push('/dashboard');
    } catch (error: any) {
      console.error(error);
      let errorMessage = "Ocorreu um erro ao fazer login.";
      if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
        errorMessage = "Email ou senha inválidos. Por favor, tente novamente.";
      }
      toast({
        title: "Falha no Login",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
        setIsSubmitting(false);
    }
  };
  
  if (loading || user) {
     return (
        <div className="flex h-screen w-full items-center justify-center bg-background">
            <NextLeapLogo className="h-24 w-24 animate-pulse text-primary" />
        </div>
     );
  }
  
  return (
    <div className="flex h-screen w-full flex-col items-center justify-center bg-background p-4 overflow-hidden">
      <div className="absolute inset-0 -z-10 h-full w-full bg-background">
        <div className="absolute bottom-0 left-0 right-0 top-0 bg-[linear-gradient(to_right,#4f4f4f2e_1px,transparent_1px),linear-gradient(to_bottom,#4f4f4f2e_1px,transparent_1px)] bg-[size:14px_24px] [mask-image:radial-gradient(ellipse_80%_50%_at_50%_0%,#000_70%,transparent_100%)]"></div>
      </div>
      <div
        className={cn(
          'flex flex-col items-center justify-center space-y-8 text-center transition-all duration-1000',
          isMounted ? 'opacity-100' : 'opacity-0 -translate-y-5'
        )}
      >
        <div className="relative animate-in fade-in zoom-in-50 duration-1000">
          <NextLeapLogo className="h-24 w-24 text-primary drop-shadow-[0_0_10px_hsl(var(--primary))]" />
        </div>

        <div className="flex flex-col items-center space-y-2 animate-in fade-in-0 slide-in-from-bottom-5 delay-300 duration-700">
          <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl md:text-6xl">
            NextLeap.web
          </h1>
          <p className="max-w-[600px] text-muted-foreground md:text-xl">
            Bem-vindo ao Painel Administrativo. Faça login para continuar.
          </p>
        </div>

        <div className="w-full max-w-sm animate-in fade-in-0 slide-in-from-bottom-5 delay-500 duration-700">
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="grid gap-2 text-left">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                 <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                 <Input 
                    id="email" 
                    type="email" 
                    placeholder="seu-email@exemplo.com" 
                    required 
                    className="pl-9 bg-secondary/50"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                  />
              </div>
            </div>
             <div className="grid gap-2 text-left">
              <Label htmlFor="password">Senha</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  id="password" 
                  type="password" 
                  placeholder="••••••••" 
                  required 
                  className="pl-9 bg-secondary/50"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                />
              </div>
            </div>
            <Button type="submit" size="lg" className="w-full group glow-shadow glow-shadow-hover transition-all duration-300" disabled={isSubmitting}>
              {isSubmitting ? 'Entrando...' : 'Entrar'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}


export default function LoginPage() {
  return (
    <FirebaseClientProvider>
      <LoginContent />
    </FirebaseClientProvider>
  )
}
