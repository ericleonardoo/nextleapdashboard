'use client';
import { StatCards } from "@/components/dashboard/stat-cards";
import { useClients } from "@/hooks/use-clients";
import { DateRangePicker } from "@/components/dashboard/date-range-picker";
import { useState } from "react";
import { DateRange } from "react-day-picker";
import { subDays } from "date-fns";
import { ChartsGrid } from "@/components/dashboard/charts";

export default function DashboardPage() {
    const { clients, isLoaded } = useClients();
    const [date, setDate] = useState<DateRange | undefined>({
      from: subDays(new Date(), 29),
      to: new Date(),
    });

    if (!isLoaded) {
      return <div className="flex items-center justify-center h-full">Carregando...</div>
    }

    return (
        <div className="flex flex-1 flex-col gap-6">
            <div className="flex justify-end">
              <DateRangePicker date={date} onDateChange={setDate} />
            </div>
            <StatCards clients={clients || []} dateRange={date} />
            <ChartsGrid clients={clients || []} dateRange={date} />
        </div>
    );
}
