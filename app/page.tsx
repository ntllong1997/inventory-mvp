'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';

export default function LoginPage() {
  const [selectedMode, setSelectedMode] = useState<'employee' | 'manager'>('employee');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const { login } = useAuth();
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (login(selectedMode, pin)) {
      router.push(selectedMode === 'manager' ? '/alerts' : '/count');
    } else {
      setError('Invalid PIN');
      setPin('');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 via-white to-orange-50 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-amber-600 mb-2">🧋</h1>
          <h2 className="text-3xl font-bold text-slate-900 mb-2">Inventory Check</h2>
          <p className="text-slate-600">Restaurant inventory management</p>
        </div>

        <div className="card">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-3">
                Select Role
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedMode('employee')}
                  className={`p-4 rounded-lg border-2 transition-all ${
                    selectedMode === 'employee'
                      ? 'border-amber-500 bg-amber-50 text-amber-900'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <div className="text-2xl mb-1">👤</div>
                  <div className="font-medium">Employee</div>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedMode('manager')}
                  className={`p-4 rounded-lg border-2 transition-all ${
                    selectedMode === 'manager'
                      ? 'border-amber-500 bg-amber-50 text-amber-900'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <div className="text-2xl mb-1">👨‍💼</div>
                  <div className="font-medium">Manager</div>
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="pin" className="block text-sm font-medium text-slate-700 mb-2">
                Enter PIN
              </label>
              <input
                id="pin"
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                className="input text-center text-2xl tracking-widest"
                placeholder="••••"
                maxLength={4}
                required
              />
              {error && (
                <p className="mt-2 text-sm text-red-600">{error}</p>
              )}
            </div>

            <button type="submit" className="btn btn-primary w-full">
              Login
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-slate-200">
            <p className="text-xs text-slate-500 text-center">
              Demo PINs: Employee = 1234 | Manager = 5678
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
