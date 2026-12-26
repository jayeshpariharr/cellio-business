import React from 'react';
import { useBusiness } from './context/BusinessContext';
import { Layout } from './components/Layout';
import { AuthOnboarding } from './pages/AuthOnboarding';
import { Dashboard } from './pages/Dashboard';
import { RetailInventory } from './pages/RetailInventory';
import { POSBilling } from './pages/POSBilling';
import { PurchasesSuppliers } from './pages/PurchasesSuppliers';
import { RepickExchange } from './pages/RepickExchange';
import { SpareParts } from './pages/SpareParts';
import { RepairJobs } from './pages/RepairJobs';
import { ToolsOutsourced } from './pages/ToolsOutsourced';
import { ServiceCatalogue } from './pages/ServiceCatalogue';
import { RepairLeads } from './pages/RepairLeads';
import { CustomersUdhari } from './pages/CustomersUdhari';
import { MarketplaceCenter } from './pages/MarketplaceCenter';
import { StaffAttendance } from './pages/StaffAttendance';
import { Finance } from './pages/Finance';
import { BrandSchemes } from './pages/BrandSchemes';
import { CellioAds } from './pages/CellioAds';
import { Reports } from './pages/Reports';
import { Settings } from './pages/Settings';
import { Card, Button } from './components/UI';

const ROUTE_MAP = {
  dashboard: Dashboard,
  inventory: RetailInventory,
  pos: POSBilling,
  purchases: PurchasesSuppliers,
  repick: RepickExchange,
  spare_parts: SpareParts,
  repair_jobs: RepairJobs,
  tools: ToolsOutsourced,
  services: ServiceCatalogue,
  leads: RepairLeads,
  customers: CustomersUdhari,
  marketplace: MarketplaceCenter,
  staff: StaffAttendance,
  finance: Finance,
  schemes: BrandSchemes,
  ads: CellioAds,
  reports: Reports,
  settings: Settings,
};

export default function App() {
  const { state, activeRoute, navigate, can } = useBusiness();

  if (!state.authenticated) {
    return <AuthOnboarding />;
  }

  const Page = ROUTE_MAP[activeRoute] || Dashboard;
  const restricted = activeRoute !== 'dashboard' && activeRoute !== 'settings' && !can(activeRoute, 'view');

  return (
    <Layout>
      {restricted ? (
        <Card title="Access Restricted for Current Role">
          <p className="text-sm text-[#64748B]">
            Your active role (<strong>{state.activeRole.replace(/_/g, ' ')}</strong>) does not have permission to view <strong>{activeRoute.replace(/_/g, ' ')}</strong>.
          </p>
          <div className="mt-4">
            <Button size="sm" onClick={() => navigate('dashboard')}>Return to Dashboard</Button>
          </div>
        </Card>
      ) : (
        <Page />
      )}
    </Layout>
  );
}
