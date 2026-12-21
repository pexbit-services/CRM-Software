const SETUP_KEY = 'crm-device-setup-v1';
const BANNER_KEY = 'crm-install-banner-v1';
export const INSTALL_BANNER_EVENT = 'crm-install-banner';

export function isStandaloneDisplay() {
  if (typeof window === 'undefined') return false;
  const media =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(display-mode: standalone)')
      : null;
  return Boolean(media?.matches || window.navigator.standalone === true);
}

export function isIosDevice() {
  if (typeof navigator === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent || '');
}

export function deviceSetupDone() {
  try {
    return localStorage.getItem(SETUP_KEY) === 'done';
  } catch {
    return false;
  }
}

export function markDeviceSetupDone() {
  try {
    localStorage.setItem(SETUP_KEY, 'done');
  } catch {
    /* ignore */
  }
}

export function shouldShowDevicePermissions() {
  return isStandaloneDisplay() && !deviceSetupDone();
}

export function installBannerDismissed() {
  try {
    return localStorage.getItem(BANNER_KEY) === 'closed';
  } catch {
    return false;
  }
}

export function dismissInstallBanner() {
  try {
    localStorage.setItem(BANNER_KEY, 'closed');
  } catch {
    /* ignore */
  }
}

export function shouldShowInstallBanner() {
  return !isStandaloneDisplay() && !installBannerDismissed();
}

export function installHintText() {
  if (isIosDevice()) {
    return 'On iPhone, tap Share, then Add to Home Screen. Open Pexbit from that icon and sign in.';
  }
  return 'Use the browser menu and choose Install app or Add to Home screen.';
}

export function openInstallBanner() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(INSTALL_BANNER_EVENT));
}

export function permissionLabel(state) {
  if (state === 'granted') return 'Allowed';
  if (state === 'denied') return 'Blocked';
  if (state === 'unsupported') return 'Not available';
  return 'Needed';
}
