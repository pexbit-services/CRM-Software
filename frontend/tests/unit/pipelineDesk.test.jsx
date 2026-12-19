import { describe, it, expect, afterEach } from 'vitest';
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react';
import { MemoryRouter } from 'react-router-dom';
import EnterpriseAIAdvisor from '../../src/components/EnterpriseAIAdvisor';
import { ToastProvider } from '../../src/context/ToastContext';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

describe('dashboard pipeline desk', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('shows stage counts and leaves Sales Copilot off the desk', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    act(() => {
      root.render(
        createElement(
          MemoryRouter,
          null,
          createElement(
            ToastProvider,
            null,
            createElement(EnterpriseAIAdvisor, {
              data: {
                totalLeads: 30,
                conversionRate: 0,
                statusBreakdown: [{ status: 'ASSIGNED', count: 30 }],
              },
            })
          )
        )
      );
    });

    expect(host.textContent).toContain('My pipeline by stage');
    expect(host.textContent).toContain('Assigned');
    expect(host.textContent).not.toContain('Sales Copilot');

    act(() => root.unmount());
    host.remove();
  });
});
