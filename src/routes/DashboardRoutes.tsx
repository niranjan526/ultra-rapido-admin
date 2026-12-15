import { Route } from 'react-router-dom';
import { NotificationProvider } from '../context/NotificationContext';
import { AdminProvider } from '../context/AdminContext';
import { PortalLayout } from '../components/PortalLayout';
import { RequireSuperAdmin } from '../components/RoleGuard';
import { OperationsDashboard } from '../pages/admin/OperationsDashboard';
import { LiveRidesPage } from '../pages/admin/LiveRidesPage';
import { CaptainsKycPage } from '../pages/admin/CaptainsKycPage';
import { CustomersPage } from '../pages/admin/CustomersPage';
import { SafetySupportPage } from '../pages/admin/SafetySupportPage';
import { NotificationsPage } from '../pages/NotificationsPage';
import { SuperOverviewPage } from '../pages/super/SuperOverviewPage';
import { PassCatalogPage } from '../pages/super/PassCatalogPage';
import { PricingEnginePage } from '../pages/super/PricingEnginePage';
import { FinancePayoutsPage } from '../pages/super/FinancePayoutsPage';
import { AdminsRbacPage } from '../pages/super/AdminsRbacPage';
import { PlatformSettingsPage } from '../pages/super/PlatformSettingsPage';

export function DashboardShell() {
  return (
    <NotificationProvider>
      <AdminProvider>
        <PortalLayout />
      </AdminProvider>
    </NotificationProvider>
  );
}

export function DashboardRoutes() {
  return (
    <>
      <Route path="/dashboard" element={<OperationsDashboard />} />
      <Route path="/rides" element={<LiveRidesPage />} />
      <Route path="/captains" element={<CaptainsKycPage />} />
      <Route path="/customers" element={<CustomersPage />} />
      <Route path="/safety" element={<SafetySupportPage />} />
      <Route path="/notifications" element={<NotificationsPage />} />

      <Route
        path="/super/overview"
        element={
          <RequireSuperAdmin>
            <SuperOverviewPage />
          </RequireSuperAdmin>
        }
      />
      <Route
        path="/super/passes"
        element={
          <RequireSuperAdmin>
            <PassCatalogPage />
          </RequireSuperAdmin>
        }
      />
      <Route
        path="/super/pricing"
        element={
          <RequireSuperAdmin>
            <PricingEnginePage />
          </RequireSuperAdmin>
        }
      />
      <Route
        path="/super/finance"
        element={
          <RequireSuperAdmin>
            <FinancePayoutsPage />
          </RequireSuperAdmin>
        }
      />
      <Route
        path="/super/admins"
        element={
          <RequireSuperAdmin>
            <AdminsRbacPage />
          </RequireSuperAdmin>
        }
      />
      <Route
        path="/super/settings"
        element={
          <RequireSuperAdmin>
            <PlatformSettingsPage />
          </RequireSuperAdmin>
        }
      />
    </>
  );
}
