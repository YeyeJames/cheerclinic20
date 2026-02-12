
import React, { useState } from 'react';
import { User, Account } from '../types.ts';
import { Lock, ArrowRight, AlertCircle, User as UserIcon } from 'lucide-react';

interface LoginViewProps {
  onLogin: (user: User) => void;
  accounts: Account[];
}

export const LoginView: React.FC<LoginViewProps> = ({ onLogin, accounts }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (username === 'chin' && password === 'akv2600') {
      onLogin({ username: 'chin', name: 'Dr. Chin (Admin)', role: 'Admin' });
      return;
    }
    const account = accounts.find(acc => acc.username === username);
    if (account && account.password === password) {
      onLogin({ username: account.username, name: account.name, role: account.role, linkedTherapistId: account.linkedTherapistId });
      return;
    }
    setError('帳號或密碼錯誤');
  };

  return (
    <div className="min-h-screen bg-[#fdfaf6] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl p-8 relative overflow-hidden border border-white/50">
        <div className="absolute top-[-50px] right-[-50px] w-40 h-40 bg-cheer-yellow rounded-full blur-3xl opacity-50"></div>
        <div className="relative z-10 text-center mb-10">
           <div className="w-16 h-16 bg-gradient-to-br from-cheer-yellow to-cheer-orange rounded-2xl mx-auto mb-4 flex items-center justify-center text-2xl shadow-lg">☀️</div>
           <h1 className="text-3xl font-extrabold text-stone-800">佳樂診所</h1>
           <p className="text-stone-400 mt-2">排程管理與薪資系統</p>
        </div>
        <form onSubmit={handleSubmit} className="relative z-10 space-y-6">
          <div className="relative">
            <input type="text" value={username} onChange={e => { setUsername(e.target.value); setError(''); }} className="w-full bg-stone-50 rounded-2xl px-12 py-4 outline-none font-bold" placeholder="帳號" />
            <UserIcon className="absolute left-4 top-4 text-stone-300 w-5 h-5" />
          </div>
          <div className="relative">
            <input type="password" value={password} onChange={e => { setPassword(e.target.value); setError(''); }} className="w-full bg-stone-50 rounded-2xl px-12 py-4 outline-none font-bold" placeholder="密碼" />
            <Lock className="absolute left-4 top-4 text-stone-300 w-5 h-5" />
          </div>
          {error && <div className="text-red-500 text-sm font-bold bg-red-50 p-3 rounded-xl flex items-center"><AlertCircle className="w-4 h-4 mr-2" />{error}</div>}
          <button type="submit" className="w-full bg-stone-800 text-white font-bold py-4 rounded-2xl shadow-xl flex items-center justify-center group hover:scale-[1.02] transition-transform">
            <span>登入系統</span><ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
        </form>
      </div>
    </div>
  );
};
