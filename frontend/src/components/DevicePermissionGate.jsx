import { useEffect, useState } from 'react';
import { requestDesktopPermission } from '../utils/notificationPrefs';
import { markDeviceSetupDone, permissionLabel } from '../utils/installApp';

async function readPermission(name) {
  if (!navigator.permissions?.query) return 'prompt';
  try {
    const status = await navigator.permissions.query({ name });
    return status.state === 'granted' || status.state === 'denied' ? status.state : 'prompt';
  } catch {
    return 'prompt';
  }
}

async function requestCallAccess() {
  if (!navigator.mediaDevices?.getUserMedia) return 'unsupported';
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
    return 'granted';
  } catch (err) {
    return err?.name === 'NotAllowedError' ? 'denied' : 'unsupported';
  }
}

async function requestLocationAccess() {
  if (!navigator.geolocation) return 'unsupported';
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      () => resolve('granted'),
      (err) => resolve(err?.code === 1 ? 'denied' : 'unsupported'),
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 60000 }
    );
  });
}

export default function DevicePermissionGate({ open, onDone }) {
  const [busy, setBusy] = useState(false);
  const [states, setStates] = useState({
    notifications: 'prompt',
    calls: 'prompt',
    location: 'prompt',
  });

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    (async () => {
      const notifications =
        typeof Notification === 'undefined'
          ? 'unsupported'
          : Notification.permission === 'granted' || Notification.permission === 'denied'
            ? Notification.permission
            : 'prompt';
      const calls = await readPermission('microphone');
      const location = await readPermission('geolocation');
      if (!cancelled) setStates({ notifications, calls, location });
    })();
    return () => {
      cancelled = true;
    };
  }, [open]);

  if (!open) return null;

  const finish = () => {
    markDeviceSetupDone();
    onDone?.();
  };

  const allowAll = async () => {
    setBusy(true);
    try {
      const notifications = await requestDesktopPermission();
      const calls = await requestCallAccess();
      const location = await requestLocationAccess();
      setStates({
        notifications: notifications === 'unsupported' ? 'unsupported' : notifications,
        calls,
        location,
      });
      finish();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="device-setup"
      role="dialog"
      aria-modal="true"
      aria-labelledby="device-setup-title"
    >
      <div className="device-setup__card">
        <h2 id="device-setup-title">Allow phone access</h2>
        <p>
          Pexbit needs these permissions on this phone so alerts, calls, and location stay available
          after you sign in.
        </p>
        <ul className="device-setup__list">
          <li>
            <span>Notifications</span>
            <strong>{permissionLabel(states.notifications)}</strong>
          </li>
          <li>
            <span>Call access</span>
            <strong>{permissionLabel(states.calls)}</strong>
          </li>
          <li>
            <span>Location</span>
            <strong>{permissionLabel(states.location)}</strong>
          </li>
        </ul>
        <button
          type="button"
          className="btn-primary device-setup__allow"
          onClick={allowAll}
          disabled={busy}
        >
          {busy ? 'Waiting for permission…' : 'Allow permissions'}
        </button>
        <button type="button" className="device-setup__later" onClick={finish} disabled={busy}>
          Continue
        </button>
      </div>
    </div>
  );
}
