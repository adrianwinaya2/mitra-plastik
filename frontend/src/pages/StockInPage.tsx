import React, { useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../utils/api';
import { formatRupiah } from '../utils/formatRupiah';

interface Product {
  id: string;
  name: string;
  sku: string;
  price: number;
  stock: number;
  unit: string;
}

interface CartItem {
  product: Product;
  quantity: number;
  price: number;
}

const StockInPage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);

  const fetchProducts = useCallback(async () => {
    try {
      const res = await apiFetch('/products/?page_size=500');
      const data = await res.json();
      setProducts(data.results || []);
    } catch {
      setMessage({ type: 'error', text: 'Gagal memuat produk. Pastikan terhubung ke server.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) || p.sku.toLowerCase().includes(search.toLowerCase())
  );

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(c => c.product.id === product.id);
      if (existing) {
        return prev.map(c => c.product.id === product.id ? { ...c, quantity: c.quantity + 1 } : c);
      }
      return [...prev, { product, quantity: 1, price: product.price }];
    });
  };

  const updateQty = (productId: string, qty: number) => {
    if (qty <= 0) { setCart(prev => prev.filter(c => c.product.id !== productId)); return; }
    setCart(prev => prev.map(c => c.product.id === productId ? { ...c, quantity: qty } : c));
  };

  const updatePrice = (productId: string, price: number) => {
    setCart(prev => prev.map(c => c.product.id === productId ? { ...c, price } : c));
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(c => c.product.id !== productId));
  };

  const total = cart.reduce((sum, c) => sum + c.price * c.quantity, 0);

  const handleSubmit = async () => {
    if (cart.length === 0) return;
    const items = cart.map(c => ({
      product_id: c.product.id, quantity: c.quantity, price: c.price,
      product_name: c.product.name, product_sku: c.product.sku,
    }));
    try {
      const res = await apiFetch('/transactions/create/', {
        method: 'POST',
        body: JSON.stringify({ transaction_type: 'purchase', items, notes: '' }),
      });
      if (res.ok) {
        setMessage({ type: 'success', text: 'Barang masuk berhasil dicatat!' });
        setCart([]);
        fetchProducts();
      } else {
        const err = await res.json();
        setMessage({ type: 'error', text: err.error || 'Gagal mencatat barang masuk' });
      }
    } catch {
      setMessage({ type: 'error', text: 'Gagal terhubung ke server. Fitur barang masuk membutuhkan koneksi.' });
    }
    setTimeout(() => setMessage(null), 3000);
  };

  if (loading) return <div className="text-center text-gray-500 py-10">Memuat...</div>;

  return (
    <div className="flex flex-col lg:flex-row gap-4 h-full">
      <div className="flex-1 min-w-0">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">Barang Masuk</h2>
        <input type="text" placeholder="Cari produk..." value={search} onChange={e => setSearch(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:border-slate-500 mb-4" />
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="bg-gray-50 text-left text-xs text-gray-500 uppercase tracking-wider">
                <th className="px-4 py-3">SKU</th><th className="px-4 py-3">Nama</th><th className="px-4 py-3 text-right">Harga</th><th className="px-4 py-3 text-right">Stok</th><th className="px-4 py-3 text-center">Aksi</th>
              </tr></thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">Tidak ada produk</td></tr>
                ) : filtered.map(p => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs text-gray-500">{p.sku}</td>
                    <td className="px-4 py-3 font-medium text-gray-800">{p.name}</td>
                    <td className="px-4 py-3 text-right">{formatRupiah(p.price)}</td>
                    <td className="px-4 py-3 text-right">{p.stock} {p.unit}</td>
                    <td className="px-4 py-3 text-center">
                      <button onClick={() => addToCart(p)} className="px-3 py-1 bg-slate-700 text-white text-xs rounded hover:bg-slate-800">+ Tambah</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="lg:w-80 xl:w-96 bg-white rounded-lg border border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-100"><h3 className="font-semibold text-gray-800">Daftar Barang Masuk</h3></div>
        <div className="flex-1 overflow-auto p-4">
          {message && <div className={`mb-3 p-2 rounded text-sm ${message.type === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'}`}>{message.text}</div>}
          {cart.length === 0 ? (
            <div className="text-center text-gray-400 text-sm py-8">Belum ada barang</div>
          ) : (
            <div className="space-y-3">
              {cart.map(c => (
                <div key={c.product.id} className="border border-gray-100 rounded p-2">
                  <div className="flex items-start justify-between">
                    <div className="text-sm font-medium text-gray-800 truncate flex-1">{c.product.name}</div>
                    <button onClick={() => removeFromCart(c.product.id)} className="text-red-400 hover:text-red-600 text-xs ml-2">x</button>
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    <div className="flex-1">
                      <label className="text-xs text-gray-400">Qty</label>
                      <input type="number" min="1" value={c.quantity} onChange={e => updateQty(c.product.id, parseInt(e.target.value) || 0)} className="w-full px-2 py-1 border border-gray-200 rounded text-sm" />
                    </div>
                    <div className="flex-1">
                      <label className="text-xs text-gray-400">Harga Beli</label>
                      <input type="number" min="0" value={c.price} onChange={e => updatePrice(c.product.id, parseInt(e.target.value) || 0)} className="w-full px-2 py-1 border border-gray-200 rounded text-sm" />
                    </div>
                  </div>
                  <div className="text-right text-sm font-medium text-gray-700 mt-1">{formatRupiah(c.price * c.quantity)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="p-4 border-t border-gray-100">
          <div className="flex justify-between items-center mb-3">
            <span className="text-sm text-gray-500">Total</span>
            <span className="text-lg font-bold text-gray-800">{formatRupiah(total)}</span>
          </div>
          <button onClick={handleSubmit} disabled={cart.length === 0} className={`w-full py-2.5 rounded text-sm font-medium transition-colors ${cart.length === 0 ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-slate-700 text-white hover:bg-slate-800'}`}>
            Simpan Barang Masuk
          </button>
        </div>
      </div>
    </div>
  );
};

export default StockInPage;
