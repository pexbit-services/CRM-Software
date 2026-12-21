import { describe, it, expect } from 'vitest';
import { revisionChanged } from '../../src/utils/workspaceSync.js';
import {
  dismissInstallBanner,
  permissionLabel,
  shouldShowDevicePermissions,
  shouldShowInstallBanner,
} from '../../src/utils/installApp.js';

describe('workspace sync revision', () => {
  it('refreshes only after a later workspace revision arrives', () => {
    expect(revisionChanged(null, '10:aa')).toBe(false);
    expect(revisionChanged('10:aa', '10:aa')).toBe(false);
    expect(revisionChanged('10:aa', '11:bb')).toBe(true);
    expect(revisionChanged('10:aa', '0')).toBe(false);
  });
});

describe('install app setup', () => {
  it('labels permission results for the phone setup screen', () => {
    expect(permissionLabel('granted')).toBe('Allowed');
    expect(permissionLabel('denied')).toBe('Blocked');
    expect(permissionLabel('unsupported')).toBe('Not available');
    expect(permissionLabel('prompt')).toBe('Needed');
  });

  it('does not open the permission screen in a normal browser tab', () => {
    expect(shouldShowDevicePermissions()).toBe(false);
  });

  it('shows the install popup until Close is chosen', () => {
    const store = new Map();
    const memory = {
      getItem: (key) => (store.has(key) ? store.get(key) : null),
      setItem: (key, value) => store.set(key, String(value)),
      removeItem: (key) => store.delete(key),
    };
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: memory });
    expect(shouldShowInstallBanner()).toBe(true);
    dismissInstallBanner();
    expect(shouldShowInstallBanner()).toBe(false);
  });
});
