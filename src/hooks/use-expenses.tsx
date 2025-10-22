'use client';

import React, { createContext, useContext, ReactNode } from 'react';
import { useCollection, useFirestore } from '@/firebase';
import { collection, doc, addDoc, updateDoc, deleteDoc, query, orderBy, serverTimestamp } from 'firebase/firestore';
import { useToast } from './use-toast';

export type ExpenseType = "Comum" | "Fixo" | "Mensal" | "Anual";

export interface Expense {
  id: string;
  description: string;
  amount: number;
  type: ExpenseType;
  date: string;
}

type NewExpenseData = Omit<Expense, 'id' | 'date'>;
type EditExpenseData = Expense;

interface ExpensesContextType {
  expenses: Expense[] | null;
  addExpense: (newExpense: NewExpenseData) => Promise<void>;
  editExpense: (expenseToUpdate: EditExpenseData) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  isLoaded: boolean;
}

const ExpensesContext = createContext<ExpensesContextType | undefined>(undefined);

export function ExpensesProvider({ children }: { children: ReactNode }) {
  const firestore = useFirestore();
  const { toast } = useToast();

  const expensesQuery = firestore ? query(collection(firestore, 'expenses'), orderBy('date', 'desc')) : null;
  const { data: expenses, isLoading: isLoaded } = useCollection<Expense>(expensesQuery);

  const addExpense = async (newExpense: NewExpenseData) => {
    if (!firestore) return;
    try {
      await addDoc(collection(firestore, 'expenses'), {
        ...newExpense,
        date: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Failed to add expense:", error);
      toast({ title: 'Erro ao adicionar despesa', variant: 'destructive' });
    }
  };

  const editExpense = async (expenseToUpdate: EditExpenseData) => {
    if (!firestore) return;
    const expenseRef = doc(firestore, 'expenses', expenseToUpdate.id);
    try {
      await updateDoc(expenseRef, { ...expenseToUpdate });
    } catch (error) {
      console.error("Failed to edit expense:", error);
      toast({ title: 'Erro ao editar despesa', variant: 'destructive' });
    }
  };

  const deleteExpense = async (id: string) => {
    if (!firestore) return;
    try {
      await deleteDoc(doc(firestore, 'expenses', id));
    } catch (error) {
      console.error("Failed to delete expense:", error);
      toast({ title: 'Erro ao excluir despesa', variant: 'destructive' });
    }
  };

  const value = { expenses, addExpense, editExpense, deleteExpense, isLoaded: !isLoaded };

  return (
    <ExpensesContext.Provider value={value}>
      {children}
    </ExpensesContext.Provider>
  );
}

export function useExpenses() {
  const context = useContext(ExpensesContext);
  if (context === undefined) {
    throw new Error('useExpenses must be used within a ExpensesProvider');
  }
  return context;
}
