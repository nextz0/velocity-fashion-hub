"use client";
import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { ShoppingBag, Loader2, Package, CheckCircle, XCircle, TrendingUp } from 'lucide-react';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function Home() {
  const [items, setItems] = useState<any[]>([]);
  const [loadingId, setLoadingId] = useState<number | null>(null); 
  const [toast, setToast] = useState<{ type: 'success' | 'error', msg: string } | null>(null);

  const fetchItems = async () => {
    try {
      const res = await fetch('http://localhost:8080/items');
      const data = await res.json();
      setItems(data.sort((a: any, b: any) => a.id - b.id));
    } catch (error) {
      console.error("Failed to fetch", error);
    }
  };

  useEffect(() => {
    fetchItems();

    // Real-time Listener
    const channel = supabase
      .channel('realtime-items')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'items' }, (payload) => {
        setItems((current) =>
          current.map((item) => item.id === payload.new.id ? payload.new : item)
        );
        // Effect visual: flash screen or highlight could go here
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  // ฟังก์ชันสั่งซื้อ
  const handleOrder = async (itemId: number) => {
    setLoadingId(itemId);
    setToast(null); // Clear previous toast

    try {
      const res = await fetch('http://localhost:8080/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ item_id: itemId, customer_tier: 'SVIP' }),
      });

      const result = await res.json();

      if (!res.ok) throw new Error(result.error || result.message);

      // Success Feedback
      setToast({ type: 'success', msg: `Success! ${result.message}` });

    } catch (err: any) {
      // Error Feedback
      setToast({ type: 'error', msg: err.message });
    } finally {
      setLoadingId(null);
      // Auto hide toast after 3 seconds
      setTimeout(() => setToast(null), 3000);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white font-sans selection:bg-cyan-500 selection:text-black relative overflow-hidden">

      {/* Background Gradients */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-cyan-500/10 rounded-full blur-[128px] pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-purple-500/10 rounded-full blur-[128px] pointer-events-none" />

      <div className="max-w-5xl mx-auto px-6 py-12 relative z-10">

        {/* Header Section */}
        <header className="mb-12 flex flex-col md:flex-row justify-between items-center border-b border-gray-800 pb-8">
          <div>
            <h1 className="text-5xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-600">
              Velocity <span className="text-white">Hub</span>
            </h1>
            <p className="text-gray-400 mt-2 flex items-center gap-2">
              <TrendingUp size={18} className="text-cyan-400" />
              High-Speed Fashion Inventory System
            </p>
          </div>
        </header>

        {/* Toast Notification */}
        {toast && (
          <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-6 py-4 rounded-xl shadow-2xl backdrop-blur-md border animate-in slide-in-from-right duration-300 ${toast.type === 'success'
              ? 'bg-green-500/10 border-green-500/50 text-green-400'
              : 'bg-red-500/10 border-red-500/50 text-red-400'
            }`}>
            {toast.type === 'success' ? <CheckCircle size={24} /> : <XCircle size={24} />}
            <span className="font-semibold">{toast.msg}</span>
          </div>
        )}

        {/* Product Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {items.map((item) => {
            const isSoldOut = item.stock <= 0;
            const stockPercent = Math.min((item.stock / 10) * 100, 100); 

            return (
              <div
                key={item.id}
                className={`group relative bg-gray-900/50 border border-gray-800 hover:border-cyan-500/50 rounded-2xl p-6 transition-all duration-300 hover:shadow-[0_0_30px_-5px_rgba(6,182,212,0.15)] ${isSoldOut ? 'opacity-60 grayscale' : ''}`}
              >
                {/* Image Display Logic */}
                <div className="w-full h-48 bg-gray-800 rounded-xl mb-6 flex items-center justify-center relative overflow-hidden group-hover:scale-[1.02] transition-transform">

                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Package size={48} className="text-gray-700" />
                  )}

                  {/* Badge */}
                  <div className="absolute top-3 left-3 bg-black/60 backdrop-blur text-xs px-2 py-1 rounded border border-gray-700 text-gray-300">
                    Collection 2025
                  </div>
                </div>

                {/* Content */}
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h2 className="text-xl font-bold text-white mb-1 group-hover:text-cyan-400 transition-colors">
                      {item.name}
                    </h2>
                    <p className="text-gray-400 text-sm">Ref: #883-{item.id}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-white">{item.price?.toLocaleString()} ฿</p>
                  </div>
                </div>

                {/* Real-time Stock Indicator */}
                <div className="mb-6 bg-gray-800 rounded-full h-2 w-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 ease-out ${item.stock < 3 ? 'bg-red-500' : 'bg-cyan-400'
                      }`}
                    style={{ width: `${stockPercent}%` }}
                  />
                </div>

                <div className="flex justify-between items-end mb-6">
                  <div className="flex flex-col">
                    <span className="text-xs text-gray-500 uppercase font-bold tracking-wider">Inventory Live</span>
                    <span className={`text-4xl font-mono font-bold tracking-tighter transition-all duration-300 ${item.stock < 3 ? 'text-red-500 scale-110 origin-left' : 'text-white'
                      }`}>
                      {item.stock}
                    </span>
                  </div>
                  {isSoldOut && (
                    <span className="text-red-500 font-bold border border-red-500/30 bg-red-500/10 px-3 py-1 rounded text-sm">
                      SOLD OUT
                    </span>
                  )}
                </div>

                {/* Action Button */}
                <button
                  onClick={() => handleOrder(item.id)}
                  disabled={isSoldOut || loadingId === item.id}
                  className={`w-full py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all duration-200 relative overflow-hidden ${isSoldOut
                      ? 'bg-gray-800 text-gray-500 cursor-not-allowed'
                      : 'bg-cyan-500 hover:bg-cyan-400 text-black shadow-lg shadow-cyan-500/20 active:scale-95'
                    }`}
                >
                  {loadingId === item.id ? (
                    <>
                      <Loader2 className="animate-spin" size={20} /> Processing...
                    </>
                  ) : isSoldOut ? (
                    'Unavailable'
                  ) : (
                    <>
                      <ShoppingBag size={20} /> Secure Checkout
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>


      </div>
    </div>
  );
}