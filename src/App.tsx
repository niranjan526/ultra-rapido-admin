import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { MobileFrame } from './components/MobileFrame';
import { RequireAuth } from './components/RoleGuard';
import { AuthRoutes } from './routes/AuthRoutes';
import { DashboardRoutes, DashboardShell } from './routes/DashboardRoutes';

export function App() {
  return (
    <AuthProvider>
      <MobileFrame>
        <BrowserRouter>
          <Routes>
            {AuthRoutes()}
            <Route
              element={
                <RequireAuth>
                  <DashboardShell />
                </RequireAuth>
              }
            >
              {DashboardRoutes()}
            </Route>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </MobileFrame>
    </AuthProvider>
  );
}

export default App;
