import { apiFetch } from './api';
import { getUnsyncedTransactions, markTransactionSynced } from './db';

export async function syncOfflineTransactions(): Promise<number> {
  const unsynced = await getUnsyncedTransactions();
  if (unsynced.length === 0) return 0;

  let syncedCount = 0;

  try {
    const res = await apiFetch('/transactions/sync/', {
      method: 'POST',
      body: JSON.stringify({
        transactions: unsynced.map(tx => ({
          client_id: tx.client_id,
          transaction_type: tx.transaction_type,
          items: tx.items,
          notes: tx.notes,
        })),
      }),
    });

    if (res.ok) {
      const data = await res.json();
      for (const result of data.results) {
        if (result.status === 'synced' || result.status === 'already_synced') {
          const tx = unsynced.find(t => t.client_id === result.client_id);
          if (tx) {
            await markTransactionSynced(tx.id);
            syncedCount++;
          }
        }
      }
    }
  } catch {}

  return syncedCount;
}

let syncInterval: ReturnType<typeof setInterval> | null = null;

export function startAutoSync(onSync?: (count: number) => void): void {
  if (syncInterval) return;

  const doSync = async () => {
    if (navigator.onLine) {
      const count = await syncOfflineTransactions();
      if (count > 0 && onSync) onSync(count);
    }
  };

  window.addEventListener('online', doSync);
  syncInterval = setInterval(doSync, 30000);
  doSync();
}

export function stopAutoSync(): void {
  if (syncInterval) {
    clearInterval(syncInterval);
    syncInterval = null;
  }
}
