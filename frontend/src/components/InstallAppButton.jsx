import { isStandaloneDisplay, openInstallBanner } from '../utils/installApp';
import { useState } from 'react';
import DevicePermissionGate from './DevicePermissionGate';

export default function InstallAppButton({ rail = false }) {
  const [permissionsOpen, setPermissionsOpen] = useState(false);

  const openInstall = () => {
    if (isStandaloneDisplay()) {
      setPermissionsOpen(true);
      return;
    }
    openInstallBanner();
  };

  return (
    <>
      <button
        type="button"
        className={`crm-nav-link crm-nav-link--idle install-app-btn${rail ? ' crm-nav-link--rail' : ''}`}
        onClick={openInstall}
        title="Install app"
        aria-label="Install app"
      >
        <span className="crm-nav-ico" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <path
              d="M12 4v10m0 0 3.5-3.5M12 14 8.5 10.5M5 18h14"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        {!rail ? <span className="truncate flex-1 text-left">Install app</span> : null}
      </button>
      <DevicePermissionGate open={permissionsOpen} onDone={() => setPermissionsOpen(false)} />
    </>
  );
}
