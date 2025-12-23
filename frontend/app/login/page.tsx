"use client";
import { useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { useRouter } from 'next/navigation';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: any) => {
    e.preventDefault();
    setLoading(true);

    // Login ผ่าน Supabase Auth
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      alert('Login Failed: ' + error.message);
    } else {
      // เช็ค Role แบบง่ายๆ (สำหรับ Demo)
      if (email.includes('admin')) {
        router.push('/admin'); // ไปหน้า Admin
      } else {
        router.push('/'); // ไปหน้าซื้อของ
      }
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center">
      <form onSubmit={handleLogin} className="bg-gray-900 p-8 rounded-xl border border-gray-800 w-96">
        <h1 className="text-2xl font-bold mb-6 text-cyan-400">Login System</h1>
        
        <div className="mb-4">
          <label className="block mb-2 text-sm">Email</label>
          <input 
            type="email" 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-gray-800 border border-gray-700 rounded p-2 text-white"
            placeholder="admin@mercil.com"
          />
        </div>
        
        <div className="mb-6">
          <label className="block mb-2 text-sm">Password</label>
          <input 
            type="password" 
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full bg-gray-800 border border-gray-700 rounded p-2 text-white"
          />
        </div>

        <button 
          disabled={loading}
          className="w-full bg-cyan-600 hover:bg-cyan-500 p-3 rounded font-bold transition"
        >
          {loading ? 'Signing In...' : 'Login'}
        </button>
        
        <p className="mt-4 text-xs text-gray-500 text-center">
          *Tip: Create user in Supabase Authentication first.
        </p>
      </form>
    </div>
  );
}