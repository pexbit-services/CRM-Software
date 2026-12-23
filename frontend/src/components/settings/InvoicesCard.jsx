import LottieLoader from '../LottieLoader';
import EmptyMotionAvatar from '../dashboard/EmptyMotionAvatar';
import { useEffect, useState } from 'react';
import { billingApi } from '../../api';
import { formatInr } from '../../constants/modularPricing';
import { getApiErrorMessage } from '../../utils/apiError';

function kindLabel(kind) {
  if (kind === 'AI') return 'Pex AI';
  if (kind === 'SEATS') return 'Seats';
  return 'Plan';
}

export default function InvoicesCard() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    billingApi
      .invoices()
      .then((res) => {
        if (!cancelled) setRows(res.data?.data || []);
      })
      .catch((err) => {
        if (!cancelled) setError(getApiErrorMessage(err, 'Could not load invoices'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="profile-card">
      <div className="profile-card-head">
        <div>
          <h2 className="profile-card-title">Paid invoices</h2>
          <p className="profile-card-sub">Plan, seats, and Pex AI payments for this workspace</p>
        </div>
      </div>
      {loading ? <LottieLoader size="sm" /> : null}
      {error ? <p className="text-sm">{error}</p> : null}
      {!loading && !error && rows.length === 0 ? (
        <EmptyMotionAvatar
          cat
          label="No paid invoices yet."
          hint="Payments for this workspace show up here"
        />
      ) : null}
      {rows.length ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted border-b border-default">
                <th className="pb-2 pr-3 font-semibold">Invoice</th>
                <th className="pb-2 pr-3 font-semibold">Item</th>
                <th className="pb-2 pr-3 font-semibold">Paid</th>
                <th className="pb-2 font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-default">
                  <td className="py-2 pr-3 font-medium">{row.id}</td>
                  <td className="py-2 pr-3">
                    {kindLabel(row.kind)} · {row.title}
                  </td>
                  <td className="py-2 pr-3">
                    {row.paidAt ? new Date(row.paidAt).toLocaleString('en-IN') : '—'}
                  </td>
                  <td className="py-2">{formatInr(row.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
