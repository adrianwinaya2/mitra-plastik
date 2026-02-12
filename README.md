# POS Toko Plastik

Sistem Point of Sale (POS) untuk toko plastik dengan fitur offline mode.

## Arsitektur

- **Backend**: Django + Django REST Framework (SQLite)
- **Frontend**: React.js + TypeScript + Tailwind CSS
- **Offline**: IndexedDB untuk cache produk dan transaksi offline, auto-sync saat online

## Fitur

- Kasir (POS) - penjualan barang dengan keranjang
- Manajemen Produk - CRUD produk dan kategori
- Barang Masuk - pencatatan stok masuk
- Riwayat Transaksi - log semua transaksi
- Offline Mode - transaksi tetap bisa dilakukan tanpa koneksi server

## Cara Menjalankan

### Backend
```bash
cd backend
pip install django djangorestframework django-cors-headers
python manage.py migrate
python manage.py runserver 0.0.0.0:8000
```

### Frontend
```bash
cd frontend
npm install
npm start
```

Frontend berjalan di `http://localhost:3000`, Backend API di `http://localhost:8000/api/`

## API Endpoints

- `GET/POST /api/products/` - List/Create produk
- `GET/PUT/DELETE /api/products/{id}/` - Detail/Update/Delete produk
- `GET/POST /api/categories/` - List/Create kategori
- `GET /api/transactions/` - List transaksi
- `POST /api/transactions/create/` - Buat transaksi baru
- `POST /api/transactions/sync/` - Sync transaksi offline
