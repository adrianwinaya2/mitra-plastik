const DB_NAME = 'pos_toko_plastik';
const DB_VERSION = 1;

export interface ProductRecord {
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

export interface CartItem {
  product: ProductRecord;
  quantity: number;
  price: number;
}

export interface OfflineTransaction {
  id: string;
  client_id: string;
  transaction_type: 'sale' | 'purchase';
  items: { product_id: string; quantity: number; price: number; product_name: string; product_sku: string }[];
  total_amount: number;
  notes: string;
  created_at: string;
  synced: boolean;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains('products')) {
        db.createObjectStore('products', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('offline_transactions')) {
        const store = db.createObjectStore('offline_transactions', { keyPath: 'id' });
        store.createIndex('synced', 'synced', { unique: false });
      }
    };
  });
}

export async function saveProductsToLocal(products: ProductRecord[]): Promise<void> {
  const db = await openDB();
  const tx = db.transaction('products', 'readwrite');
  const store = tx.objectStore('products');
  store.clear();
  products.forEach(p => store.put(p));
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getLocalProducts(): Promise<ProductRecord[]> {
  const db = await openDB();
  const tx = db.transaction('products', 'readonly');
  const store = tx.objectStore('products');
  const request = store.getAll();
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveOfflineTransaction(transaction: OfflineTransaction): Promise<void> {
  const db = await openDB();
  const tx = db.transaction('offline_transactions', 'readwrite');
  const store = tx.objectStore('offline_transactions');
  store.put(transaction);
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getOfflineTransactions(): Promise<OfflineTransaction[]> {
  const db = await openDB();
  const tx = db.transaction('offline_transactions', 'readonly');
  const store = tx.objectStore('offline_transactions');
  const request = store.getAll();
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function getUnsyncedTransactions(): Promise<OfflineTransaction[]> {
  const all = await getOfflineTransactions();
  return all.filter(tx => !tx.synced);
}

export async function markTransactionSynced(id: string): Promise<void> {
  const db = await openDB();
  const tx = db.transaction('offline_transactions', 'readwrite');
  const store = tx.objectStore('offline_transactions');
  const getReq = store.get(id);
  return new Promise((resolve, reject) => {
    getReq.onsuccess = () => {
      const record = getReq.result;
      if (record) {
        record.synced = true;
        store.put(record);
      }
      tx.oncomplete = () => resolve();
    };
    getReq.onerror = () => reject(getReq.error);
  });
}

export async function updateLocalProductStock(productId: string, quantityChange: number): Promise<void> {
  const db = await openDB();
  const tx = db.transaction('products', 'readwrite');
  const store = tx.objectStore('products');
  const getReq = store.get(productId);
  return new Promise((resolve, reject) => {
    getReq.onsuccess = () => {
      const product = getReq.result;
      if (product) {
        product.stock += quantityChange;
        store.put(product);
      }
      tx.oncomplete = () => resolve();
    };
    getReq.onerror = () => reject(getReq.error);
  });
}
