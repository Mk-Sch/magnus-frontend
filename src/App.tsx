import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './features/auth/LoginPage';
import DashboardLayout from './layouts/DashboardLayout';
import DashboardPage from './features/dashboard/DashboardPage';
import InventoryPage from './features/inventory/InventoryPage';
import { useAuthStore } from './store/authStore';
import POSPage from './features/pos/POSPage';
import CategoriesPage from './features/categories/CategoriesPage';
import CustomersPage from './features/customers/CustomersPage';
import AlertsPage from './features/inventory/AlertsPage';
import KardexPage from './features/inventory/KardexPage';
import { getUserRoleFromToken } from './utils/jwt';
import { canAccessInventoryModules } from './features/inventory/types';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const token = useAuthStore((state) => state.token);
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

function InventoryRoleRoute({ children }: { children: React.ReactNode }) {
  const token = useAuthStore((state) => state.token);
  const role = getUserRoleFromToken(token);

  if (!canAccessInventoryModules(role)) {
    return <Navigate to="/dashboard/pos" replace />;
  }
  return children;
}

function App() {
  const token = useAuthStore((state) => state.token);
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to={token ? "/dashboard" : "/login"} replace />} />
        <Route path="/login" element={token ? <Navigate to="/dashboard" replace /> : <LoginPage />} />

        <Route 
          path="/dashboard" 
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="pos" element={<POSPage />} />
          <Route path="inventario" element={<InventoryPage />} />
          <Route path="categorias" element={<CategoriesPage />} />
          <Route path="clientes" element={<CustomersPage />} />
          <Route
            path="alertas"
            element={
              <InventoryRoleRoute>
                <AlertsPage />
              </InventoryRoleRoute>
            }
          />
          <Route
            path="kardex"
            element={
              <InventoryRoleRoute>
                <KardexPage />
              </InventoryRoleRoute>
            }
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;