import React, { useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../utils/api';
import { formatRupiah } from '../utils/formatRupiah';

interface Product {
  id: string;
  name: string;
  sku: string;
  category: string | null;
  category_name: string;
  price: number;
  stock: number;
  unit: string;
  is_active: boolean;
}

interface Category {
  id: string;
  name: string;
}

const ProductsPage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({
    name: '', sku: '', category: '', price: '', stock: '', unit: 'pcs', is_active: true,
  });
  const [error, setError] = useState('');

  const fetchProducts = useCallback(async () => {
    try {
      const res = await apiFetch(`/products/?search=${search}`);
      const data = await res.json();
      setProducts(data.results || []);
    } catch {
      setError('Gagal memuat produk');
    } finally {
      setLoading(false);
    }
  }, [search]);

  const fetchCategories = useCallback(async () => {
    try {
      const res = await apiFetch('/categories/');
      const data = await res.json();
      setCategories(data.results || []);
    } catch {}
  }, []);

  useEffect(() => { fetchProducts(); fetchCategories(); }, [fetchProducts, fetchCategories]);

  const resetForm = () => {
    setForm({ name: '', sku: '', category: '', price: '', stock: '', unit: 'pcs', is_active: true });
    setEditingProduct(null);
    setShowForm(false);
    setError('');
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setForm({
      name: product.name, sku: product.sku, category: product.category || '',
      price: String(product.price), stock: String(product.stock), unit: product.unit, is_active: product.is_active,
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const payload = {
      name: form.name, sku: form.sku, category: form.category || null,
      price: parseInt(form.price), stock: parseInt(form.stock), unit: form.unit, is_active: form.is_active,
    };
    try {
      const url = editingProduct ? `/products/${editingProduct.id}/` : '/products/';
      const method = editingProduct ? 'PUT' : 'POST';
      const res = await apiFetch(url, { method, body: JSON.stringify(payload) });
      if (!res.ok) { const err = await res.json(); setError(JSON.stringify(err)); return; }
      resetForm();
      fetchProducts();
    } catch {
      setError('Gagal menyimpan produk. Pastikan terhubung ke server.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Hapus produk ini?')) return;
    try { await apiFetch(`/products/${id}/`, { method: 'DELETE' }); fetchProducts(); }
    catch { setError('Gagal menghapus produk.'); }
  };

  const handleAddCategory = async () => {
    const name = window.prompt('Nama kategori baru:');
    if (!name) return;
    try {
      const res = await apiFetch('/categories/', { method: 'POST', body: JSON.stringify({ name }) });
      if (res.ok) fetchCategories();
    } catch {}
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <h2 className="text-xl font-semibold text-gray-800">Manajemen Produk</h2>
        <div className="flex gap-2">
          <button onClick={handleAddCategory} className="px-3 py-2 bg-gray-200 text-gray-700 text-sm rounded hover:bg-gray-300 transition-colors">+ Kategori</button>
          <button onClick={() => { resetForm(); setShowForm(true); }} className="px-4 py-2 bg-slate-700 text-white text-sm rounded hover:bg-slate-800 transition-colors">+ Produk Baru</button>
        </div>
      </div>

      {showForm && (
        <div className="bg-white rounded-lg border border-gray-200 p-5 mb-6">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">{editingProduct ? 'Edit Produk' : 'Tambah Produk Baru'}</h3>
          {error && <div className="bg-red-50 text-red-600 text-sm p-3 rounded mb-4">{error}</div>}
          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div><label className="block text-xs text-gray-500 mb-1">Nama Produk</label><input type="text" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:border-slate-500" /></div>
            <div><label className="block text-xs text-gray-500 mb-1">SKU</label><input type="text" required value={form.sku} onChange={e => setForm({ ...form, sku: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:border-slate-500" /></div>
            <div><label className="block text-xs text-gray-500 mb-1">Kategori</label><select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:border-slate-500"><option value="">-- Tanpa Kategori --</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div><label className="block text-xs text-gray-500 mb-1">Harga (Rp)</label><input type="number" required min="0" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:border-slate-500" /></div>
            <div><label className="block text-xs text-gray-500 mb-1">Stok</label><input type="number" required min="0" value={form.stock} onChange={e => setForm({ ...form, stock: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:border-slate-500" /></div>
            <div><label className="block text-xs text-gray-500 mb-1">Satuan</label><input type="text" required value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:border-slate-500" /></div>
            <div className="sm:col-span-2 lg:col-span-3 flex items-center gap-4">
              <label className="flex items-center gap-2 text-sm text-gray-600"><input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} className="rounded" />Aktif</label>
              <div className="flex-1" />
              <button type="button" onClick={resetForm} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800">Batal</button>
              <button type="submit" className="px-4 py-2 bg-slate-700 text-white text-sm rounded hover:bg-slate-800">Simpan</button>
            </div>
          </form>
        </div>
      )}

      <div className="mb-4"><input type="text" placeholder="Cari produk..." value={search} onChange={e => setSearch(e.target.value)} className="w-full sm:w-72 px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:border-slate-500" /></div>

      {loading ? (<div className="text-center text-gray-500 py-10">Memuat...</div>) : (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="bg-gray-50 text-left text-xs text-gray-500 uppercase tracking-wider">
                <th className="px-4 py-3">SKU</th><th className="px-4 py-3">Nama</th><th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3 text-right">Harga</th><th className="px-4 py-3 text-right">Stok</th>
                <th className="px-4 py-3 text-center">Status</th><th className="px-4 py-3 text-center">Aksi</th>
              </tr></thead>
              <tbody className="divide-y divide-gray-100">
                {products.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">Belum ada produk</td></tr>
                ) : products.map(p => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs text-gray-500">{p.sku}</td>
                    <td className="px-4 py-3 font-medium text-gray-800">{p.name}</td>
                    <td className="px-4 py-3 text-gray-500">{p.category_name || '-'}</td>
                    <td className="px-4 py-3 text-right">{formatRupiah(p.price)}</td>
                    <td className="px-4 py-3 text-right">{p.stock} {p.unit}</td>
                    <td className="px-4 py-3 text-center"><span className={`inline-block px-2 py-0.5 rounded text-xs ${p.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>{p.is_active ? 'Aktif' : 'Nonaktif'}</span></td>
                    <td className="px-4 py-3 text-center">
                      <button onClick={() => handleEdit(p)} className="text-slate-600 hover:text-slate-800 text-xs mr-2">Edit</button>
                      <button onClick={() => handleDelete(p.id)} className="text-red-500 hover:text-red-700 text-xs">Hapus</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductsPage;
