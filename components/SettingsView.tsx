
import React, { useState } from 'react';
import { Therapist, Treatment, Category, AuditLogEntry, Account, UserRole } from '../types.ts';
import { DataService } from '../services/dataService.ts';
import { Trash2, Save, RotateCcw, Download, Upload, ScrollText, User, Shield, Key, AlertTriangle } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { Modal } from './ui/Modal.tsx';

interface SettingsViewProps {
  therapists: Therapist[];
  onSaveTherapists: (therapists: Therapist[], logInfo?: { action: string, details: string }) => void;
  treatments: Treatment[];
  onSaveTreatments: (treatments: Treatment[], logInfo?: { action: string, details: string }) => void;
  auditLogs: AuditLogEntry[];
  onLogAction: (action: string, details: string) => void;
  accounts: Account[];
  onSaveAccounts: (accounts: Account[], logInfo?: { action: string, details: string }) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ 
    therapists, onSaveTherapists, 
    treatments, onSaveTreatments,
    auditLogs, onLogAction,
    accounts, onSaveAccounts
}) => {
  const [activeTab, setActiveTab] = useState<'therapists' | 'treatments' | 'accounts' | 'system' | 'logs'>('therapists');
  const [deleteConfirm, setDeleteConfirm] = useState({ isOpen: false, type: '', id: '', name: '' });

  const handleUpdateTherapist = (id: string, field: keyof Therapist, value: any) => {
    const updated = therapists.map(t => t.id === id ? { ...t, [field]: value } : t);
    onSaveTherapists(updated, { action: '更新治療師', details: id });
  };

  return (
    <div className="space-y-6">
      <div className="flex border-b overflow-x-auto">
        {['therapists', 'treatments', 'accounts', 'system', 'logs'].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab as any)} className={`px-6 py-2 font-bold ${activeTab === tab ? 'border-b-2 border-stone-800' : 'text-stone-400'}`}>
                {tab}
            </button>
        ))}
      </div>
      <div className="bg-white p-6 rounded-3xl border min-h-[400px]">
          {activeTab === 'therapists' && (
              <div className="space-y-4">
                  {therapists.map(t => (
                      <div key={t.id} className="flex items-center gap-4 p-4 bg-stone-50 rounded-2xl">
                          <input className="bg-transparent font-bold" value={t.name} onChange={e => handleUpdateTherapist(t.id, 'name', e.target.value)} />
                      </div>
                  ))}
              </div>
          )}
      </div>
    </div>
  );
};
