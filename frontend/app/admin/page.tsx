"use client";
import { useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { Upload, Plus } from 'lucide-react';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function AdminPage() {
  const [name, setName] = useState('');
  const [stock, setStock] = useState(10);
  const [price, setPrice] = useState(0);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleCreateItem = async (e: any) => {
    e.preventDefault();
    if (!imageFile) return alert('Please select an image');
    setUploading(true);

    try {
      // Upload Image to Supabase Storage
      const fileName = `${Date.now()}-${imageFile.name}`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('product-images') // ชื่อ Bucket ที่เราสร้าง
        .upload(fileName, imageFile);

      if (uploadError) throw uploadError;

        // Get Public URL
      const { data: { publicUrl } } = supabase.storage
        .from('product-images')
        .getPublicUrl(fileName);

      // Send Data to Golang Backend
      const res = await fetch('http://localhost:8080/admin/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          stock: Number(stock),
          price: Number(price),
          image_url: publicUrl 
        }),
      });   

      if (res.ok) {
        alert('Item created successfully!');
        // Reset form
        setName('');
        setStock(10);
        setImageFile(null);
      } else {
        alert('Failed to save to backend');
      }

    } catch (error: any) {
      alert('Error: ' + error.message);
    }
    setUploading(false);
  };

  return (
    <div className="min-h-screen bg-black text-white p-10 flex flex-col items-center">
      <h1 className="text-3xl font-bold mb-8 text-cyan-400">Admin Dashboard: Add Product</h1>
      
      <form onSubmit={handleCreateItem} className="bg-gray-900 p-8 rounded-xl border border-gray-800 w-full max-w-lg shadow-2xl">
        
        {/* Image Upload */}
        <div className="mb-6 border-2 border-dashed border-gray-700 rounded-lg p-6 text-center hover:border-cyan-500 transition cursor-pointer relative">
          <input 
            type="file" 
            accept="image/*"
            onChange={(e) => setImageFile(e.target.files?.[0] || null)}
            className="absolute inset-0 opacity-0 cursor-pointer"
          />
          <div className="flex flex-col items-center text-gray-400">
            <Upload size={32} className="mb-2" />
            <p>{imageFile ? imageFile.name : 'Click to upload image'}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
                <label className="block text-sm mb-1">Product Name</label>
                <input type="text" value={name} onChange={e => setName(e.target.value)} className="w-full bg-gray-800 border border-gray-700 rounded p-2"/>
            </div>
            <div>
                <label className="block text-sm mb-1">Price (THB)</label>
                <input type="number" value={price} onChange={e => setPrice(Number(e.target.value))} className="w-full bg-gray-800 border border-gray-700 rounded p-2"/>
            </div>
        </div>

        <div className="mb-6">
            <label className="block text-sm mb-1">Initial Stock</label>
            <input type="number" value={stock} onChange={e => setStock(Number(e.target.value))} className="w-full bg-gray-800 border border-gray-700 rounded p-2"/>
        </div>

        <button disabled={uploading} className="w-full bg-green-600 hover:bg-green-500 p-3 rounded font-bold flex items-center justify-center gap-2">
            {uploading ? 'Uploading...' : <><Plus size={20}/> Add Product to Database</>}
        </button>

      </form>
    </div>
  );
}