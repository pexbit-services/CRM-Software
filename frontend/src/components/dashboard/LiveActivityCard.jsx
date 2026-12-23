import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useNotifications } from '../../context/NotificationContext';
import { useCrmRange } from '../../context/CrmRangeContext';
import { buildLiveActivity, timeAgo } from '../../utils/callActivity';
import EmptyMotionAvatar from './EmptyMotionAvatar';

const KIND_LABEL = { call: 'Call', alert: 'Alert', lead: 'Customer' };

export default function LiveActivityCard({ calls = [], leads = [], statusLabels = {} }) {
  const { withRange } = useCrmRange();
  const inbox = useNotifications();
  const notifications = inbox?.notifications;
  const items = useMemo(
    () => buildLiveActivity({ calls, notifications, leads, statusLabels }),
    [calls, notifications, leads, statusLabels]
  );

  return (
    <div className="dash-v2__card live-feed">
      <div className="dash-v2__card-head">
        <h2>Live activity</h2>
        <span className="live-feed__pulse">
          <span className="live-feed__dot" aria-hidden="true" />
          Auto updating
        </span>
      </div>
      {items.length === 0 ? (
        <EmptyMotionAvatar label="No recent moves" hint="Calls, alerts and updates land here" />
      ) : (
        <ul className="live-feed__list" aria-live="polite">
          {items.map((item) => {
            const body = (
              <>
                <span className={`live-feed__kind live-feed__kind--${item.kind}`}>
                  {KIND_LABEL[item.kind]}
                </span>
                <span className="live-feed__body">
                  <span className="live-feed__title">{item.title}</span>
                  {item.detail ? <span className="live-feed__detail">{item.detail}</span> : null}
                </span>
                <span className="live-feed__time">{timeAgo(item.at)}</span>
              </>
            );
            return (
              <li key={item.key}>
                {item.notification ? (
                  <button
                    type="button"
                    className="live-feed__row"
                    onClick={() => inbox.handleNotificationClick(item.notification)}
                  >
                    {body}
                  </button>
                ) : (
                  <Link
                    className="live-feed__row"
                    to={withRange(item.leadId ? `/leads/${item.leadId}` : '/calls')}
                  >
                    {body}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
