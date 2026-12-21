import { useEffect, useState } from 'react';
import {
  INSTALL_BANNER_EVENT,
  dismissInstallBanner,
  installHintText,
  isStandaloneDisplay,
  shouldShowInstallBanner,
} from '../utils/installApp';
import DevicePermissionGate from './DevicePermissionGate';

export default function InstallAppBanner() {
  const [installEvent, setInstallEvent] = useState(null);
  const [open, setOpen] = useState(() => shouldShowInstallBanner());
  const [hint, setHint] = useState('');
  const [permissionsOpen, setPermissionsOpen] = useState(false);

  useEffect(() => {
    const onPrompt = (event) => {
      event.preventDefault();
      setInstallEvent(event);
    };
    const onInstalled = () => {
      setInstallEvent(null);
      setOpen(false);
      setPermissionsOpen(true);
    };
    const onOpen = () => {
      if (isStandaloneDisplay()) {
        setPermissionsOpen(true);
        return;
      }
      setHint('');
      setOpen(true);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener(INSTALL_BANNER_EVENT, onOpen);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener(INSTALL_BANNER_EVENT, onOpen);
    };
  }, []);

  const close = () => {
    dismissInstallBanner();
    setOpen(false);
    setHint('');
  };

  const install = async () => {
    if (installEvent) {
      installEvent.prompt();
      const choice = await installEvent.userChoice;
      setInstallEvent(null);
      if (choice?.outcome === 'accepted') {
        setOpen(false);
        setPermissionsOpen(true);
      }
      return;
    }
    setHint(installHintText());
  };

  return (
    <>
      {open ? (
        <div className="install-banner" role="dialog" aria-labelledby="install-banner-title">
          <div className="install-banner__copy">
            <p id="install-banner-title">Install Pexbit</p>
            <span>
              Add the app on this phone, then sign in and allow notifications, call access, and
              location.
            </span>
            {hint ? <span className="install-banner__hint">{hint}</span> : null}
          </div>
          <div className="install-banner__actions">
            <button type="button" className="btn-primary install-banner__install" onClick={install}>
              Install
            </button>
            <button
              type="button"
              className="install-banner__close"
              onClick={close}
              aria-label="Close"
            >
              Close
            </button>
          </div>
        </div>
      ) : null}
      <DevicePermissionGate open={permissionsOpen} onDone={() => setPermissionsOpen(false)} />
    </>
  );
}
