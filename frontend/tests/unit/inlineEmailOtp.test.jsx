import { describe, it, expect, vi, afterEach } from 'vitest';
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import InlineEmailOtp from '../../src/components/auth/InlineEmailOtp';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

function typeDigit(input, value) {
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  setter.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

function renderOtp(props) {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  act(() => {
    root.render(createElement(InlineEmailOtp, props));
  });
  return {
    host,
    unmount() {
      act(() => root.unmount());
      host.remove();
    },
  };
}

describe('inline email OTP', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('clears a digit on backspace and closes the panel from Back', () => {
    const onCancel = vi.fn();
    const view = renderOtp({
      email: 'owner@example.com',
      otpSent: true,
      maskedEmail: 'ow•••@example.com',
      onCancel,
    });

    const inputs = [...view.host.querySelectorAll('input')];
    expect(inputs).toHaveLength(6);

    act(() => {
      typeDigit(inputs[0], '4');
    });
    expect(view.host.querySelectorAll('input')[0].value).toBe('4');

    act(() => {
      view.host
        .querySelectorAll('input')[0]
        .dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true }));
    });
    expect(view.host.querySelectorAll('input')[0].value).toBe('');

    const back = [...view.host.querySelectorAll('button')].find(
      (btn) => btn.textContent === 'Back'
    );
    expect(back).toBeTruthy();
    act(() => {
      back.click();
    });
    expect(onCancel).toHaveBeenCalled();
    expect(view.host.querySelector('.auth-email-otp-panel')).toBeNull();
    view.unmount();
  });
});
