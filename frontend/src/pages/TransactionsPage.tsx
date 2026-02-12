import React, { useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../utils/api';
import { formatRupiah } from '../utils/formatRupiah';

interface TransactionItem {
  id: string;
  product_name: string;
  product_sku: string;
  quantity: number;
  price: number;
  subtotal: number;
}

interface Transaction {
  id: string;
  transaction_type: string;
  invoice_number: string;
  total_amount: number;
  notes: string;
  created_at: string;
  items: TransactionItem[];
}

const TransactionsPage: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fetchTransactions = useCallback(async () => {
    try {
      const q = filter ? `?type=${filter}` : '';
      const res = await apiFetch(`/transactions/${q}`);
      const data = await res.json();
      setTransactions(data.results || []);
    } catch {} finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => { fetchTransactions(); }, [fetchTransactions]);

  const formatDate = (iso: string) => {
    return new Date(iso).toLocaleString('id-ID', {
      day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <h2 className="text-xl font-semibold text-gray-800">Riwayat Transaksi</h2>
        <div className="flex gap-2">
          <button onClick={() => setFilter('')} className={`px-3 py-1.5 text-sm rounded transition-colors ${filter === '' ? 'bg-slate-700 text-white' : 'bg-gray-200 text-gray-600 hover:bg-gray-300'}`}>Semua</button>
          <button onClick={() => setFilter('sale')} className={`px-3 py-1.5 text-sm rounded transition-colors ${filter === 'sale' ? 'bg-slate-700 text-white' : 'bg-gray-200 text-gray-600 hover:bg-gray-300'}`}>Penjualan</button>
          <button onClick={() => setFilter('purchase')} className={`px-3 py-1.5 text-sm rounded transition-colors ${filter === 'purchase' ? 'bg-slate-700 text-white' : 'bg-gray-200 text-gray-600 hover:bg-gray-300'}`}>Pembelian</button>
        </div>
      </div>

      {loading ? (<div className="text-center text-gray-500 py-10">Memuat...</div>) : (
        <div className="space-y-2">
          {transactions.length === 0 ? (
            <div className="text-center text-gray-400 py-10">Belum ada transaksi</div>
          ) : transactions.map(tx => (
            <div key={tx.id} className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <button onClick={() => setExpandedId(expandedId === tx.id ? null : tx.id)} className="w-full px-4 py-3 flex items-center gap-4 text-left hover:bg-gray-50 transition-colors">
                <span className={`px-2 py-0.5 rounded text-xs font-medium ${tx.transaction_type === 'sale' ? 'bg-sky-50 text-sky-700' : 'bg-emerald-50 text-emerald-700'}`}>
                  {tx.transaction_type === 'sale' ? 'Jual' : 'Beli'}
                </span>
                <span className="text-sm font-mono text-gray-500">{tx.invoice_number}</span>
                <span className="flex-1" />
                <span className="text-sm font-semibold text-gray-800">{formatRupiah(tx.total_amount)}</span>
                <span className="text-xs text-gray-400">{formatDate(tx.created_at)}</span>
                <svg className={`w-4 h-4 text-gray-400 transition-transform ${expandedId === tx.id ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
              </button>
              {expandedId === tx.id && (
                <div className="px-4 pb-3 border-t border-gray-100">
                  <table className="w-full text-sm mt-2">
                    <thead><tr className="text-xs text-gray-400"><th className="text-left py-1">Produk</th><th className="text-right py-1">Harga</th><th className="text-right py-1">Qty</th><th className="text-right py-1">Subtotal</th></tr></thead>
                    <tbody>
                      {tx.items.map(item => (
                        <tr key={item.id} className="border-t border-gray-50">
                          <td className="py-1.5"><span className="text-gray-800">{item.product_name}</span><span className="text-gray-400 text-xs ml-2">{item.product_sku}</span></td>
                          <td className="py-1.5 text-right text-gray-600">{formatRupiah(item.price)}</td>
                          <td className="py-1.5 text-right text-gray-600">{item.quantity}</td>
                          <td className="py-1.5 text-right font-medium text-gray-800">{formatRupiah(item.subtotal)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {tx.notes && <p className="text-xs text-gray-400 mt-2">Catatan: {tx.notes}</p>}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TransactionsPage;
