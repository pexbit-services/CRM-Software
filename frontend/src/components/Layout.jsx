import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Outlet } from 'react-router-dom';
import { NotificationProvider } from '../context/NotificationContext';
import { LayoutProvider, useLayout } from '../context/LayoutContext';
import { CrmRangeProvider } from '../context/CrmRangeContext';
import { useAuth } from '../context/AuthContext';
import { useOrgSettings } from '../context/OrgSettingsContext';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import CommandPalette from './CommandPalette';
import BrandLogoOnboarding from './auth/BrandLogoOnboarding';
import PexAiAgentSheet from './pexai/PexAiAgentSheet';
import SubscribeModal from './billing/SubscribeModal';
import { clearBrandLogoSetupPending, isBrandLogoSetupPending } from '../utils/brandLogoSetup';
import { startWorkspaceSync } from '../utils/workspaceSync';
import DevicePermissionGate from './DevicePermissionGate';
import InstallAppBanner from './InstallAppBanner';
import { shouldShowDevicePermissions } from '../utils/installApp';

function LayoutShell() {
  const { sidebarOpen, pexAiOpen } = useLayout();
  const { isSuperAdmin, user } = useAuth();
  const org = useOrgSettings();
  const [showBrandLogoSetup, setShowBrandLogoSetup] = useState(false);
  const [deskFilterOpen, setDeskFilterOpen] = useState(false);
  const [subscribeOpen, setSubscribeOpen] = useState(false);
  const workspaceLocked = user?.workspaceLocked === true;

  useEffect(() => {
    if (workspaceLocked) setSubscribeOpen(true);
  }, [workspaceLocked]);

  useEffect(() => {
    const open = () => setSubscribeOpen(true);
    window.addEventListener('crm-subscribe', open);
    return () => window.removeEventListener('crm-subscribe', open);
  }, []);

  useEffect(() => {
    const sync = () =>
      setDeskFilterOpen(document.documentElement.classList.contains('desk-filter-open'));
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  /* Refresh this session when the same account changes data on another device */
  useEffect(() => {
    if (!user) return undefined;
    return startWorkspaceSync();
  }, [user]);
  const [permissionGate, setPermissionGate] = useState(false);

  useEffect(() => {
    if (!user) {
      setPermissionGate(false);
      return;
    }
    setPermissionGate(shouldShowDevicePermissions());
  }, [user]);

  useEffect(() => {
    if (!isSuperAdmin || !isBrandLogoSetupPending()) {
      setShowBrandLogoSetup(false);
      return;
    }
    if (org?.loading) return;
    if (org?.logoUrl) {
      clearBrandLogoSetupPending();
      setShowBrandLogoSetup(false);
      return;
    }
    setShowBrandLogoSetup(true);
  }, [isSuperAdmin, org?.loading, org?.logoUrl]);

  /* Phone/tablet (esp. iOS Safari): lock page scroll under the AI overlay */
  useEffect(() => {
    const root = document.documentElement;
    const { body } = document;
    const narrow = () => window.matchMedia('(max-width: 1024px)').matches;
    if (!pexAiOpen || !narrow()) {
      root.classList.remove('pex-ai-ios-lock');
      body.classList.remove('pex-ai-ios-lock');
      body.style.removeProperty('top');
      return undefined;
    }
    const scrollY = window.scrollY || window.pageYOffset || 0;
    root.classList.add('pex-ai-ios-lock');
    body.classList.add('pex-ai-ios-lock');
    body.style.top = `-${scrollY}px`;
    return () => {
      root.classList.remove('pex-ai-ios-lock');
      body.classList.remove('pex-ai-ios-lock');
      body.style.removeProperty('top');
      window.scrollTo(0, scrollY);
    };
  }, [pexAiOpen]);

  const aiSheet =
    typeof document !== 'undefined' ? (
      createPortal(<PexAiAgentSheet />, document.body)
    ) : (
      <PexAiAgentSheet />
    );

  return (
    <div
      className={`min-h-screen min-h-[100dvh] bg-app flex${pexAiOpen ? ' pex-ai-dock-open' : ''}`}
    >
      <Sidebar />
      <div
        className={`flex-1 flex flex-col min-w-0 w-full transition-[margin] duration-300 ease-out ${
          sidebarOpen ? 'lg:ml-64' : 'lg:ml-14'
        }${pexAiOpen ? ' pex-ai-dock-shift' : ''}${
          deskFilterOpen && !pexAiOpen ? ' desk-filter-shift' : ''
        }`}
      >
        <Navbar />
        {user ? <InstallAppBanner /> : null}
        <main className="flex-1 p-4 sm:p-5 lg:p-6 page-enter w-full min-w-0 overflow-x-hidden">
          <div className="w-full min-w-0">
            <Outlet />
          </div>
        </main>
      </div>
      {aiSheet}
      <BrandLogoOnboarding open={showBrandLogoSetup} onDone={() => setShowBrandLogoSetup(false)} />
      <DevicePermissionGate open={permissionGate} onDone={() => setPermissionGate(false)} />
      <SubscribeModal open={subscribeOpen} onClose={() => setSubscribeOpen(false)} />
    </div>
  );
}

export default function Layout() {
  return (
    <LayoutProvider>
      <CrmRangeProvider>
        <NotificationProvider>
          <CommandPalette />
          <LayoutShell />
        </NotificationProvider>
      </CrmRangeProvider>
    </LayoutProvider>
  );
}
