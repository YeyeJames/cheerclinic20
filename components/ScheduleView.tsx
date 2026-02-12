
import React, { useState, useMemo } from 'react';
import { format, addDays, startOfWeek, endOfWeek, eachDayOfInterval, isSameDay, parseISO, isToday, startOfMonth, endOfMonth, isSameMonth } from 'date-fns';
import { zhTW } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, Plus, Pencil, Trash2, CheckCircle, Filter, Calendar as CalendarIcon, Save } from 'lucide-react';
import { Appointment, Therapist, Treatment, ScheduleItem, User } from '../types.ts';
import { Modal } from './ui/Modal.tsx';

interface ScheduleViewProps {
  currentUser: User;
  therapists: Therapist[];
  treatments: Treatment[];
  appointments: Appointment[];
  onSave: (appointments: Appointment[], logInfo?: { action: string, details: string }) => void;
}

const ROOMS = ['二診', '3-1', '3-2', '3-3', 'rTMS室'];

export const ScheduleView: React.FC<ScheduleViewProps> = ({ currentUser, therapists, treatments, appointments, onSave }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<'day' | 'week' | 'month'>('day');
  const [filterId, setFilterId] = useState<string>(
    (currentUser.role === 'Therapist' && currentUser.linkedTherapistId) ? currentUser.linkedTherapistId : 'all'
  );

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingAppt, setEditingAppt] = useState<Appointment | null>(null);

  const canEdit = currentUser.role !== 'Therapist';

  // --- Data Logic ---
  const getTherapist = (id: string) => therapists.find(t => t.id === id);
  const getTreatment = (id: string) => treatments.find(t => t.id === id);

  const [newAppt, setNewAppt] = useState({
    patientName: '',
    therapistId: '',
    treatmentId: '',
    time: '09:00',
    date: format(new Date(), 'yyyy-MM-dd'),
    room: '3-1'
  });

  const filtered = useMemo(() => {
    let res = appointments;
    if (filterId !== 'all') res = res.filter(a => a.therapistId === filterId);
    return res.sort((a, b) => a.time.localeCompare(b.time));
  }, [appointments, filterId]);

  const getItemsForDate = (date: Date) => {
    const dayApps = filtered.filter(a => isSameDay(parseISO(a.date), date));
    const items: ScheduleItem[] = [];
    const seen = new Set<string>();

    dayApps.forEach(a => {
      if (seen.has(a.id)) return;
      const tr = getTreatment(a.treatmentId);
      if (tr?.isGroupTherapy) {
        const members = dayApps.filter(m => m.time === a.time && m.therapistId === a.therapistId && m.treatmentId === a.treatmentId);
        items.push({ type: 'group', time: a.time, therapistId: a.therapistId, treatmentId: a.treatmentId, room: a.room, appointments: members });
        members.forEach(m => seen.add(m.id));
      } else {
        items.push({ type: 'single', appointment: a });
        seen.add(a.id);
      }
    });
    return items;
  };

  const dailyItems = useMemo(() => getItemsForDate(currentDate), [filtered, currentDate]);

  // --- Handlers ---
  const handleNavigate = (dir: number) => {
    const map = { day: 1, week: 7, month: 30 };
    setCurrentDate(addDays(currentDate, dir * map[viewMode]));
  };

  const handleStatus = (id: string, status: Appointment['status']) => {
    onSave(appointments.map(a => a.id === id ? { ...a, status } : a), { action: '狀態更新', details: `ID:${id} -> ${status}` });
  };

  const handleDelete = (id: string) => {
    const target = appointments.find(a => a.id === id);
    if (window.confirm(`確定要刪除「${target?.patientName}」的預約嗎？`)) {
      onSave(appointments.filter(a => a.id !== id), { action: '刪除預約', details: target?.patientName || '' });
      setIsEditOpen(false);
    }
  };

  const handleCreate = () => {
    const tr = getTreatment(newAppt.treatmentId);
    if (!tr || !newAppt.patientName) return;
    const appt: Appointment = {
      id: Date.now().toString(),
      ...newAppt,
      status: 'Scheduled',
      priceSnapshot: tr.patientPrice,
      wageSnapshot: tr.therapistFee
    };
    onSave([...appointments, appt], { action: '新增預約', details: appt.patientName });
    setIsAddOpen(false);
    setNewAppt(prev => ({ ...prev, patientName: '' }));
  };

  return (
    <div className="space-y-6">
      {/* 頂部導覽 */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-white/80 backdrop-blur-md p-4 rounded-3xl border border-stone-100 shadow-sm sticky top-0 z-20">
        <div className="flex items-center space-x-3">
          <button onClick={() => handleNavigate(-1)} className="p-2 hover:bg-stone-50 rounded-xl transition-all"><ChevronLeft /></button>
          <div className="w-48 text-center">
            <div className="text-xl font-black text-stone-800">{format(currentDate, viewMode === 'month' ? 'yyyy年 MM月' : 'MM/dd (eee)', { locale: zhTW })}</div>
            {isToday(currentDate) && <div className="text-[10px] text-cheer-orange font-bold uppercase tracking-tighter">Today</div>}
          </div>
          <button onClick={() => handleNavigate(1)} className="p-2 hover:bg-stone-50 rounded-xl transition-all"><ChevronRight /></button>
        </div>

        <div className="flex items-center space-x-4">
          <div className="bg-stone-100 p-1 rounded-2xl flex">
            {(['day', 'week', 'month'] as const).map(m => (
              <button key={m} onClick={() => setViewMode(m)} className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${viewMode === m ? 'bg-white shadow-sm text-stone-800' : 'text-stone-400'}`}>
                {m === 'day' ? '日' : m === 'week' ? '週' : '月'}
              </button>
            ))}
          </div>
          
          <div className="flex items-center bg-white border border-stone-200 px-3 py-2 rounded-2xl">
             <Filter className="w-4 h-4 text-stone-300 mr-2" />
             <select value={filterId} onChange={e => setFilterId(e.target.value)} className="bg-transparent font-bold text-stone-600 outline-none text-sm">
                <option value="all">全部人員</option>
                {therapists.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
             </select>
          </div>

          {canEdit && (
            <button onClick={() => setIsAddOpen(true)} className="bg-stone-800 text-white p-3 rounded-2xl shadow-lg hover:scale-105 active:scale-95 transition-all">
              <Plus className="w-6 h-6" />
            </button>
          )}
        </div>
      </div>

      {/* 視圖內容渲染 */}
      <div className="min-h-[60vh]">
        {viewMode === 'day' && (
          <div className="space-y-4">
            {dailyItems.length === 0 && <div className="text-center py-40 text-stone-300 font-bold italic">本日尚無預約項目</div>}
            {dailyItems.map((item, idx) => (
              <div key={idx} className="bg-white p-5 rounded-[2rem] border border-stone-100 shadow-sm flex items-center group hover:border-cheer-yellow transition-all gap-4">
                <div className="text-2xl font-black text-stone-800 bg-stone-50 p-4 rounded-3xl w-24 text-center border border-stone-100">
                  {item.type === 'single' ? item.appointment.time : item.time}
                </div>
                <div className="flex-1">
                  <div className="flex items-center space-x-3">
                    <h3 className="text-xl font-bold text-stone-800">{item.type === 'single' ? item.appointment.patientName : '團體治療項目'}</h3>
                    {item.type === 'single' && <span className="text-[10px] px-2 py-0.5 rounded-full border border-stone-100 bg-stone-50 font-bold">{item.appointment.status}</span>}
                  </div>
                  <div className="text-sm text-stone-400 font-medium">
                    {getTherapist(item.type === 'single' ? item.appointment.therapistId : item.therapistId)?.name} • {getTreatment(item.type === 'single' ? item.appointment.treatmentId : item.treatmentId)?.name}
                    {item.room && <span className="ml-3 bg-stone-100 px-2 py-0.5 rounded text-[10px] font-black uppercase text-stone-500">{item.room}</span>}
                  </div>
                </div>
                <div className="flex space-x-2 md:opacity-0 group-hover:opacity-100 transition-opacity">
                   <button onClick={() => item.type === 'single' && handleStatus(item.appointment.id, 'Completed')} className="p-3 bg-green-50 text-green-600 rounded-2xl hover:bg-green-100"><CheckCircle size={20}/></button>
                   {canEdit && <button onClick={() => { if(item.type === 'single') { setEditingAppt(item.appointment); setIsEditOpen(true); } }} className="p-3 bg-stone-50 text-stone-400 hover:text-stone-800 rounded-2xl"><Pencil size={20}/></button>}
                </div>
              </div>
            ))}
          </div>
        )}

        {viewMode === 'week' && (
          <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
            {eachDayOfInterval({ start: startOfWeek(currentDate), end: endOfWeek(currentDate) }).map(day => (
              <div key={day.toString()} className={`bg-white/60 p-4 rounded-3xl border ${isToday(day) ? 'border-cheer-orange bg-white shadow-md' : 'border-stone-100'}`}>
                <div className={`text-center font-black mb-4 ${isToday(day) ? 'text-cheer-orange' : 'text-stone-400'}`}>
                  <div className="text-xs uppercase">{format(day, 'eee', { locale: zhTW })}</div>
                  <div className="text-xl">{format(day, 'dd')}</div>
                </div>
                <div className="space-y-2">
                   {getItemsForDate(day).map((it: any, i) => (
                     <div key={i} className="text-[10px] bg-stone-800 text-white p-2 rounded-xl font-bold truncate">
                       {it.time || it.appointment.time} {it.appointment?.patientName || '團體'}
                     </div>
                   ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {viewMode === 'month' && (
          <div className="bg-white rounded-[2.5rem] border border-stone-100 p-6 shadow-sm overflow-hidden">
             <div className="grid grid-cols-7 gap-2">
                {eachDayOfInterval({ start: startOfWeek(startOfMonth(currentDate)), end: endOfWeek(endOfMonth(currentDate)) }).map((day, idx) => {
                  const items = getItemsForDate(day);
                  const active = isSameMonth(day, currentDate);
                  return (
                    <div key={idx} onClick={() => { if(active) { setCurrentDate(day); setViewMode('day'); } }} className={`min-h-[100px] p-2 rounded-2xl border transition-all cursor-pointer ${active ? (isToday(day) ? 'border-cheer-orange bg-orange-50/20' : 'border-stone-50 hover:bg-stone-50') : 'opacity-10 pointer-events-none'}`}>
                      <div className={`text-xs font-black mb-1 ${isToday(day) ? 'text-cheer-orange' : 'text-stone-400'}`}>{format(day, 'd')}</div>
                      <div className="flex flex-wrap gap-1">{items.slice(0, 3).map((_, i) => <div key={i} className="w-1.5 h-1.5 rounded-full bg-stone-800" />)}</div>
                    </div>
                  );
                })}
             </div>
          </div>
        )}
      </div>

      {/* 編輯預約彈窗 */}
      <Modal isOpen={isEditOpen} onClose={() => setIsEditOpen(false)} title="修改預約內容">
         {editingAppt && (
           <div className="space-y-6">
              <div>
                <label className="text-[10px] font-black text-stone-300 uppercase block mb-1">個案姓名</label>
                <input className="w-full bg-stone-50 p-4 rounded-2xl font-bold text-2xl outline-none border-b-2 border-transparent focus:border-cheer-yellow transition-all" value={editingAppt.patientName} onChange={e => setEditingAppt({...editingAppt, patientName: e.target.value})} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <select className="bg-stone-50 p-3 rounded-xl font-bold" value={editingAppt.therapistId} onChange={e => setEditingAppt({...editingAppt, therapistId: e.target.value})}>
                  {therapists.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
                <select className="bg-stone-50 p-3 rounded-xl font-bold" value={editingAppt.treatmentId} onChange={e => setEditingAppt({...editingAppt, treatmentId: e.target.value})}>
                  {treatments.filter(tr => tr.category === getTherapist(editingAppt.therapistId)?.category).map(tr => <option key={tr.id} value={tr.id}>{tr.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <input type="date" className="bg-stone-50 p-3 rounded-xl font-bold text-sm" value={editingAppt.date} onChange={e => setEditingAppt({...editingAppt, date: e.target.value})} />
                <input type="time" className="bg-stone-50 p-3 rounded-xl font-bold text-sm" value={editingAppt.time} onChange={e => setEditingAppt({...editingAppt, time: e.target.value})} />
                <select className="bg-stone-50 p-3 rounded-xl font-bold text-sm" value={editingAppt.room} onChange={e => setEditingAppt({...editingAppt, room: e.target.value})}>
                  {ROOMS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="flex gap-4 pt-4 border-t border-stone-100">
                <button onClick={() => handleDelete(editingAppt.id)} className="flex-1 bg-red-50 text-red-500 py-4 rounded-3xl font-black flex items-center justify-center hover:bg-red-100 transition-colors"><Trash2 className="w-5 h-5 mr-2" /> 刪除預約</button>
                <button onClick={() => { onSave(appointments.map(a => a.id === editingAppt.id ? editingAppt : a), { action: '修改預約', details: editingAppt.patientName }); setIsEditOpen(false); }} className="flex-[2] bg-stone-800 text-white py-4 rounded-3xl font-black flex items-center justify-center hover:bg-stone-900 shadow-xl"><Save className="w-5 h-5 mr-2" /> 儲存變更</button>
              </div>
           </div>
         )}
      </Modal>

      {/* 新增預約彈窗 */}
      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="新增預約排程">
          <div className="space-y-6">
              <input className="w-full bg-stone-50 p-4 rounded-3xl font-black text-2xl outline-none focus:bg-white focus:ring-4 focus:ring-cheer-yellow/10 transition-all" placeholder="輸入個案姓名" value={newAppt.patientName} onChange={e => setNewAppt({...newAppt, patientName: e.target.value})} />
              <div className="grid grid-cols-2 gap-4">
                <select className="bg-stone-50 p-4 rounded-2xl font-bold outline-none" value={newAppt.therapistId} onChange={e => setNewAppt({...newAppt, therapistId: e.target.value})}>
                    <option value="">選擇治療師</option>
                    {therapists.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
                <select className="bg-stone-50 p-4 rounded-2xl font-bold outline-none" value={newAppt.treatmentId} onChange={e => setNewAppt({...newAppt, treatmentId: e.target.value})} disabled={!newAppt.therapistId}>
                    <option value="">選擇療程項目</option>
                    {treatments.filter(t => t.category === getTherapist(newAppt.therapistId)?.category).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-4">
                 <input type="date" className="bg-stone-50 p-4 rounded-2xl font-bold" value={newAppt.date} onChange={e => setNewAppt({...newAppt, date: e.target.value})} />
                 <input type="time" className="bg-stone-50 p-4 rounded-2xl font-bold" value={newAppt.time} onChange={e => setNewAppt({...newAppt, time: e.target.value})} />
                 <select className="bg-stone-50 p-4 rounded-2xl font-bold" value={newAppt.room} onChange={e => setNewAppt({...newAppt, room: e.target.value})}>
                     {ROOMS.map(r => <option key={r} value={r}>{r}</option>)}
                 </select>
              </div>
              <button onClick={handleCreate} className="w-full bg-stone-800 text-white py-5 rounded-4xl font-black text-xl shadow-2xl hover:scale-[1.01] active:scale-95 transition-all">確認排入系統</button>
          </div>
      </Modal>
    </div>
  );
};
