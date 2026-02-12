import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import CashierPage from './pages/CashierPage';
import ProductsPage from './pages/ProductsPage';
import StockInPage from './pages/StockInPage';
import TransactionsPage from './pages/TransactionsPage';
import { startAutoSync, stopAutoSync } from './utils/sync';

const App: React.FC = () => {
  useEffect(() => {
    startAutoSync((count) => {
      console.log(`Synced ${count} offline transactions`);
    });
    return () => stopAutoSync();
  }, []);

  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<CashierPage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/stock-in" element={<StockInPage />} />
          <Route path="/transactions" element={<TransactionsPage />} />
        </Routes>
      </Layout>
    </Router>
  );
};

export default App;
