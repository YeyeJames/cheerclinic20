
import React, { useState, useMemo } from 'react';
import { Appointment, Therapist, Treatment } from '../types.ts';
import { format, startOfMonth, endOfMonth, parseISO, isWithinInterval } from 'date-fns';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { Printer, Download } from 'lucide-react';

interface ReportsViewProps {
  appointments: Appointment[];
  therapists: Therapist[];
  treatments: Treatment[];
}

export const ReportsView: React.FC<ReportsViewProps> = ({ appointments, therapists, treatments }) => {
  const [reportMonth, setReportMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [activeTab, setActiveTab] = useState<'dashboard' | 'payroll'>('dashboard');

  const filteredAppointments = useMemo(() => {
    const start = startOfMonth(parseISO(`${reportMonth}-01`));
    const end = endOfMonth(parseISO(`${reportMonth}-01`));
    return appointments.filter(a => {
        const d = parseISO(a.date);
        return isWithinInterval(d, { start, end }) && a.status === 'Completed';
    });
  }, [appointments, reportMonth]);

  const stats = useMemo(() => {
    const totalRevenue = filteredAppointments.reduce((sum, a) => sum + (a.priceSnapshot || 0), 0);
    const totalWage = filteredAppointments.reduce((sum, a) => sum + (a.wageSnapshot || 0), 0);
    const count = filteredAppointments.length;
    const catData: Record<string, number> = {};
    filteredAppointments.forEach(a => {
        const t = treatments.find(tr => tr.id === a.treatmentId);
        if (t) catData[t.category] = (catData[t.category] || 0) + 1;
    });
    const pieData = Object.keys(catData).map(k => ({ name: k, value: catData[k] }));
    const therData: Record<string, number> = {};
    filteredAppointments.forEach(a => {
        const t = therapists.find(th => th.id === a.therapistId);
        if (t) therData[t.name] = (therData[t.name] || 0) + (a.priceSnapshot || 0);
    });
    const barData = Object.keys(therData).map(k => ({ name: k, revenue: therData[k] }));
    return { totalRevenue, totalWage, count, pieData, barData };
  }, [filteredAppointments, therapists, treatments]);

  const payrollData = useMemo(() => {
    const data: Record<string, { therapist: Therapist, appointments: Appointment[], totalWage: number }> = {};
    therapists.forEach(t => {
        const apps = filteredAppointments.filter(a => a.therapistId === t.id);
        if (apps.length > 0) {
            const wage = apps.reduce((sum, a) => sum + (a.wageSnapshot || 0), 0);
            data[t.id] = { therapist: t, appointments: apps, totalWage: wage };
        }
    });
    return Object.values(data);
  }, [therapists, filteredAppointments]);

  const COLORS = ['#f9e076', '#ffb85f', '#60a5fa', '#34d399'];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center no-print">
        <div className="flex space-x-4 items-center">
            <input type="month" value={reportMonth} onChange={(e) => setReportMonth(e.target.value)} className="bg-white border rounded-xl px-4 py-2 font-bold" />
            <div className="bg-stone-100 p-1 rounded-xl flex">
                 <button onClick={() => setActiveTab('dashboard')} className={`px-4 py-2 rounded-lg text-sm font-bold ${activeTab === 'dashboard' ? 'bg-white shadow-sm' : 'text-stone-500'}`}>數據</button>
                 <button onClick={() => setActiveTab('payroll')} className={`px-4 py-2 rounded-lg text-sm font-bold ${activeTab === 'payroll' ? 'bg-white shadow-sm' : 'text-stone-500'}`}>薪資</button>
            </div>
        </div>
      </div>

      {activeTab === 'dashboard' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-3xl border"><h3>總營收</h3><p className="text-3xl font-black">${stats.totalRevenue.toLocaleString()}</p></div>
            <div className="bg-white p-6 rounded-3xl border"><h3>總人次</h3><p className="text-3xl font-black text-cheer-orange">{stats.count}</p></div>
            <div className="bg-white p-6 rounded-3xl border"><h3>預估薪資</h3><p className="text-3xl font-black text-stone-600">${stats.totalWage.toLocaleString()}</p></div>
        </div>
      )}

      {activeTab === 'payroll' && (
        <div className="space-y-4">
            {payrollData.map(data => (
                <div key={data.therapist.id} className="bg-white rounded-2xl border p-4">
                    <div className="flex justify-between font-bold mb-2"><span>{data.therapist.name}</span><span className="text-green-600">${data.totalWage.toLocaleString()}</span></div>
                </div>
            ))}
        </div>
      )}
    </div>
  );
};
