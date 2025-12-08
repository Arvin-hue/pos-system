import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import { db } from './db';
import { fetchProducts } from './api';
import { POS } from './components/POS';
import { ProductManagement } from './components/ProductManagement';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { UserManagement } from './components/UserManagement';
import { Expenses } from './components/Expenses';
import './App.css';

import { AuthProvider } from './contexts/AuthContext';
import { Login } from './components/Login';
import { RequireAuth } from './components/RequireAuth';

// LoginPlaceholder removed


import { RequireRole } from './components/RequireRole';
import { useAuth } from './contexts/AuthContext';

// Navigation Component to handle conditional logic
const Navigation = () => {
  const { user } = useAuth();
  return (
    <nav className="sidebar">
      <h1>POS System</h1>
      <ul>
        <li><Link to="/">POS</Link></li>
        {user?.role === 'ADMIN' && (
          <>
            <li><Link to="/products">Products</Link></li>
            <li><Link to="/analytics">Analytics</Link></li>
            <li><Link to="/users">Users</Link></li>
            <li><Link to="/expenses">Expenses</Link></li>
          </>
        )}
        <li><Link to="/login">Login</Link></li>
      </ul>
    </nav>
  );
};

function App() {
  useEffect(() => {
    // Initial Product Sync
    const syncProducts = async () => {
      try {
        const response = await fetchProducts();
        await db.products.bulkPut(response.data);
        console.log('Products synced from server');
      } catch (error) {
        console.error('Failed to sync products:', error);
      }
    };
    syncProducts();

    // Real-time updates
    const socket = io('http://localhost:3000');
    socket.on('product:update', (product: any) => {
      console.log('Real-time product update:', product);
      db.products.put(product);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  return (
    <AuthProvider>
      <Router>
        <div className="app-container">
          <Navigation />
          <main className="content">
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/" element={
                <RequireAuth>
                  <POS />
                </RequireAuth>
              } />
              <Route path="/products" element={
                <RequireRole allowedRoles={['ADMIN']}>
                  <ProductManagement />
                </RequireRole>
              } />
              <Route path="/analytics" element={
                <RequireRole allowedRoles={['ADMIN']}>
                  <AnalyticsDashboard />
                </RequireRole>
              } />
              <Route path="/users" element={
                <RequireRole allowedRoles={['ADMIN']}>
                  <UserManagement />
                </RequireRole>
              } />
              <Route path="/expenses" element={
                <RequireRole allowedRoles={['ADMIN']}>
                  <Expenses />
                </RequireRole>
              } />
            </Routes>
          </main>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
