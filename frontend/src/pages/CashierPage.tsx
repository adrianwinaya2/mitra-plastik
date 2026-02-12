import React, { useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../utils/api';
import { formatRupiah } from '../utils/formatRupiah';
import { saveOfflineTransaction, getLocalProducts, saveProductsToLocal, updateLocalProductStock } from '../utils/db';
import type { ProductRecord, CartItem, OfflineTransaction } from '../utils/db';

const CashierPage: React.FC = () => {
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState('');
  const [online, setOnline] = useState(navigator.onLine);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);

  useEffect(() => {
    const h1 = () => setOnline(true);
    const h2 = () => setOnline(false);
    window.addEventListener('online', h1);
    window.addEventListener('offline', h2);
    return () => { window.removeEventListener('online', h1); window.removeEventListener('offline', h2); };
  }, []);

  const fetchProducts = useCallback(async () => {
    try {
      if (online) {
        const res = await apiFetch('/products/?active=true&page_size=500');
        const data = await res.json();
        const items = data.results || [];
        setProducts(items);
        await saveProductsToLocal(items);
      } else {
        const local = await getLocalProducts();
        setProducts(local.filter(p => p.is_active));
      }
    } catch {
      const local = await getLocalProducts();
      setProducts(local.filter(p => p.is_active));
    } finally {
      setLoading(false);
    }
  }, [online]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) || p.sku.toLowerCase().includes(search.toLowerCase())
  );

  const addToCart = (product: ProductRecord) => {
    setCart(prev => {
      const existing = prev.find(c => c.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map(c => c.product.id === product.id ? { ...c, quantity: c.quantity + 1 } : c);
      }
      if (product.stock <= 0) return prev;
      return [...prev, { product, quantity: 1, price: product.price }];
    });
  };

  const updateQty = (productId: string, qty: number) => {
    if (qty <= 0) {
      setCart(prev => prev.filter(c => c.product.id !== productId));
      return;
    }
    setCart(prev => prev.map(c => {
      if (c.product.id === productId) {
        const maxQty = Math.min(qty, c.product.stock);
        return { ...c, quantity: maxQty };
      }
      return c;
    }));
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(c => c.product.id !== productId));
  };

  const total = cart.reduce((sum, c) => sum + c.price * c.quantity, 0);

  const handleCheckout = async () => {
    if (cart.length === 0) return;

    const items = cart.map(c => ({
      product_id: c.product.id,
      quantity: c.quantity,
      price: c.price,
      product_name: c.product.name,
      product_sku: c.product.sku,
    }));

    if (online) {
      try {
        const res = await apiFetch('/transactions/create/', {
          method: 'POST',
          body: JSON.stringify({ transaction_type: 'sale', items, notes: '' }),
        });
        if (res.ok) {
          setMessage({ type: 'success', text: 'Transaksi berhasil!' });
          setCart([]);
          fetchProducts();
        } else {
          const err = await res.json();
          setMessage({ type: 'error', text: err.error || 'Gagal memproses transaksi' });
        }
      } catch {
        await saveOfflineTx(items);
      }
    } else {
      await saveOfflineTx(items);
    }

    setTimeout(() => setMessage(null), 3000);
  };

  const saveOfflineTx = async (items: OfflineTransaction['items']) => {
    const clientId = `offline-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const tx: OfflineTransaction = {
      id: clientId,
      client_id: clientId,
      transaction_type: 'sale',
      items,
      total_amount: total,
      notes: '',
      created_at: new Date().toISOString(),
      synced: false,
    };
    await saveOfflineTransaction(tx);
    for (const item of items) {
      await updateLocalProductStock(item.product_id, -item.quantity);
    }
    setMessage({ type: 'success', text: 'Transaksi disimpan offline. Akan di-sync saat online.' });
    setCart([]);
    fetchProducts();
  };

  if (loading) return <div className="text-center text-gray-500 py-10">Memuat produk...</div>;

  return (
    <div className="flex flex-col lg:flex-row gap-4 h-full">
      <div className="flex-1 min-w-0">
        <div className="mb-4 flex items-center gap-3">
          <h2 className="text-xl font-semibold text-gray-800">Kasir</h2>
          {!online && <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-xs rounded">Offline</span>}
        </div>
        <input type="text" placeholder="Cari produk (nama / SKU)..." value={search} onChange={e => setSearch(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:border-slate-500 mb-4" />
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
          {filtered.map(p => (
            <button key={p.id} onClick={() => addToCart(p)} disabled={p.stock <= 0} className={`text-left p-3 rounded-lg border transition-colors ${p.stock <= 0 ? 'bg-gray-50 border-gray-200 opacity-50 cursor-not-allowed' : 'bg-white border-gray-200 hover:border-slate-400 hover:shadow-sm'}`}>
              <div className="font-medium text-sm text-gray-800 truncate">{p.name}</div>
              <div className="text-xs text-gray-400 mt-0.5">{p.sku}</div>
              <div className="text-sm font-semibold text-slate-700 mt-1">{formatRupiah(p.price)}</div>
              <div className="text-xs text-gray-400 mt-0.5">Stok: {p.stock} {p.unit}</div>
            </button>
          ))}
          {filtered.length === 0 && <div className="col-span-full text-center text-gray-400 py-8">Tidak ada produk ditemukan</div>}
        </div>
      </div>

      <div className="lg:w-80 xl:w-96 bg-white rounded-lg border border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-100">
          <h3 className="font-semibold text-gray-800">Keranjang</h3>
        </div>
        <div className="flex-1 overflow-auto p-4">
          {message && (
            <div className={`mb-3 p-2 rounded text-sm ${message.type === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'}`}>{message.text}</div>
          )}
          {cart.length === 0 ? (
            <div className="text-center text-gray-400 text-sm py-8">Keranjang kosong</div>
          ) : (
            <div className="space-y-3">
              {cart.map(c => (
                <div key={c.product.id} className="flex items-start gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-800 truncate">{c.product.name}</div>
                    <div className="text-xs text-gray-400">{formatRupiah(c.price)}</div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => updateQty(c.product.id, c.quantity - 1)} className="w-6 h-6 flex items-center justify-center rounded bg-gray-100 text-gray-600 hover:bg-gray-200 text-xs">-</button>
                    <span className="w-8 text-center text-sm">{c.quantity}</span>
                    <button onClick={() => updateQty(c.product.id, c.quantity + 1)} className="w-6 h-6 flex items-center justify-center rounded bg-gray-100 text-gray-600 hover:bg-gray-200 text-xs">+</button>
                  </div>
                  <div className="text-sm font-medium text-gray-800 w-20 text-right">{formatRupiah(c.price * c.quantity)}</div>
                  <button onClick={() => removeFromCart(c.product.id)} className="text-red-400 hover:text-red-600 text-xs ml-1">x</button>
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
          <button onClick={handleCheckout} disabled={cart.length === 0} className={`w-full py-2.5 rounded text-sm font-medium transition-colors ${cart.length === 0 ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-slate-700 text-white hover:bg-slate-800'}`}>
            Bayar
          </button>
        </div>
      </div>
    </div>
  );
};

export default CashierPage;
