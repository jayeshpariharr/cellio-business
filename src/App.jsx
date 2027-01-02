import React from 'react';
import { useBusiness } from './context/BusinessContext';
import { Layout } from './components/Layout';
import { AuthOnboarding } from './pages/AuthOnboarding';
import { Dashboard } from './pages/Dashboard';
import { ProductsDashboard } from './pages/ProductsDashboard';
import { RetailInventory } from './pages/RetailInventory';
import { POSBilling } from './pages/POSBilling';
import { BillingInvoices } from './pages/BillingInvoices';
import { SmartDispatchSim } from './pages/SmartDispatchSim';
import { PurchasesSuppliers } from './pages/PurchasesSuppliers';
import { RepickExchange } from './pages/RepickExchange';
import { AcquireDevices } from './pages/AcquireDevices';
import { CustomerInquiries } from './pages/CustomerInquiries';
import { WholesaleMarketplace } from './pages/WholesaleMarketplace';
import { WholesaleSellerStudio } from './pages/WholesaleSellerStudio';
import { MasterCatalogue } from './pages/MasterCatalogue';
import { OrdersHub } from './pages/OrdersHub';
import { SpareParts } from './pages/SpareParts';
import { RepairJobs } from './pages/RepairJobs';
import { RepairMarketplace } from './pages/RepairMarketplace';
import { ToolsOutsourced } from './pages/ToolsOutsourced';
import { ServiceCatalogue } from './pages/ServiceCatalogue';
import { RepairLeads } from './pages/RepairLeads';
import { CustomersUdhari } from './pages/CustomersUdhari';
import { MarketplaceCenter } from './pages/MarketplaceCenter';
import { ListingStudio } from './pages/ListingStudio';
import { StaffAttendance } from './pages/StaffAttendance';
import { Finance } from './pages/Finance';
import { ProfitCommission } from './pages/ProfitCommission';
import { BrandSchemes } from './pages/BrandSchemes';
import { CellioAds } from './pages/CellioAds';
import { Entitlements } from './pages/Entitlements';
import { Reports } from './pages/Reports';
import { Settings } from './pages/Settings';
import { Card, Button } from './components/UI';

const ROUTE_MAP = {
  dashboard: Dashboard,
  products: ProductsDashboard,
  inventory: RetailInventory,
  pos: BillingInvoices,
  billing_invoices: BillingInvoices,
  dispatch_sim: SmartDispatchSim,
  purchases: PurchasesSuppliers,
  repick: RepickExchange,
  acquire: AcquireDevices,
  inquiries: CustomerInquiries,
  wholesale: WholesaleMarketplace,
  wholesale_sell: WholesaleSellerStudio,
  master_catalog: MasterCatalogue,
  orders: OrdersHub,
  spare_parts: SpareParts,
  repair_jobs: RepairJobs,
  repair_marketplace: RepairMarketplace,
  tools: ToolsOutsourced,
  services: ServiceCatalogue,
  leads: RepairLeads,
  customers: CustomersUdhari,
  marketplace: MarketplaceCenter,
  listing_studio: ListingStudio,
  staff: StaffAttendance,
  finance: Finance,
  profit_commission: ProfitCommission,
  schemes: BrandSchemes,
  ads: CellioAds,
  entitlements: Entitlements,
  reports: Reports,
  settings: Settings,
};

export default function App() {
  const { state, activeRoute, navigate, can, isModuleEnabled, toggleModule } = useBusiness();

  if (!state.authenticated) {
    return <AuthOnboarding />;
  }

  const Page = ROUTE_MAP[activeRoute] || Dashboard;
  const alwaysOpen = activeRoute === 'dashboard' || activeRoute === 'products' || activeRoute === 'listing_studio' || activeRoute === 'settings' || activeRoute === 'orders' || activeRoute === 'dispatch_sim' || activeRoute === 'repair_marketplace' || activeRoute === 'wholesale_sell' || activeRoute === 'master_catalog' || activeRoute === 'profit_commission' || activeRoute === 'billing_invoices';
  const moduleDisabled = !alwaysOpen && !isModuleEnabled(activeRoute);
  const restricted = !alwaysOpen && !can(activeRoute === 'wholesale_sell' ? 'wholesale' : activeRoute, 'view');

  return (
    <Layout>
      {moduleDisabled ? (
        <Card title="Module Currently Disabled">
          <p className="text-sm text-[#64748B]">
            <strong>{activeRoute.replace(/_/g, ' ')}</strong> is currently turned off in your business setup. No data was deleted.
          </p>
          <div className="mt-4 flex gap-2">
            <Button size="sm" onClick={() => toggleModule(activeRoute)}>Enable Module</Button>
            <Button size="sm" variant="secondary" onClick={() => navigate('dashboard')}>Return Home</Button>
          </div>
        </Card>
      ) : restricted ? (
        <Card title="Access Restricted for Current Role">
          <p className="text-sm text-[#64748B]">
            Your active role (<strong>{state.activeRole.replace(/_/g, ' ')}</strong>) does not have permission to view <strong>{activeRoute.replace(/_/g, ' ')}</strong>.
          </p>
          <div className="mt-4">
            <Button size="sm" onClick={() => navigate('dashboard')}>Return Home</Button>
          </div>
        </Card>
      ) : (
        <Page />
      )}
    </Layout>
  );
}
