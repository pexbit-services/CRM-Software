import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { followUpsApi, leadsApi, notificationsApi } from '../api';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { useToast } from '../context/ToastContext';
import { userCanAccessLeads } from '../utils/planAccess';
import {
  INBOX_TABS,
  filterInbox,
  relativeTime,
  shouldDismissSwipe,
} from '../utils/notificationInbox';

const TYPE_LABELS = {
  LEAD_ASSIGNED: 'Lead',
  FOLLOW_UP_REMINDER: 'Follow-up',
  MISSED_FOLLOW_UP: 'Missed',
  MISSED_CALL: 'Missed call',
  SYSTEM_INCIDENT: 'System',
  DAILY_INSIGHT: 'Today',
  CALL_RECORDING: 'Call',
  DUPLICATE_LEAD: 'Activity',
  CALENDAR_EVENT: 'Calendar',
  ADMIN_NOTICE: 'Team',
  REPORT_SHARED: 'Report',
};

const SWIPE_THRESHOLD = 88;
const LOAD_ERROR =
  'Something went wrong. Please try again later or contact Pexbit (infopexbit@gmail.com).';

function useCompactInbox() {
  const readCompact = () => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth < 1024 || window.matchMedia('(pointer: coarse)').matches;
  };
  const [compact, setCompact] = useState(readCompact);

  useEffect(() => {
    const widthMq = window.matchMedia('(max-width: 1023px)');
    const pointerMq = window.matchMedia('(pointer: coarse)');
    const onChange = () => setCompact(readCompact());
    onChange();
    widthMq.addEventListener('change', onChange);
    pointerMq.addEventListener('change', onChange);
    return () => {
      widthMq.removeEventListener('change', onChange);
      pointerMq.removeEventListener('change', onChange);
    };
  }, []);

  return compact;
}

function SwipeNoticeRow({ n, typeIcons, onOpen, onDismiss, onHandled, enableSwipe }) {
  const cardRef = useRef(null);
  const startX = useRef(0);
  const startY = useRef(0);
  const dragging = useRef(false);
  const axis = useRef('');
  const offsetRef = useRef(0);
  const [offset, setOffset] = useState(0);
  const [exiting, setExiting] = useState(false);
  const unread = !n.isRead;

  const setSwipeOffset = (value) => {
    offsetRef.current = value;
    setOffset(value);
  };

  const finishDismiss = useCallback(
    (dir) => {
      setExiting(true);
      setSwipeOffset(dir * (typeof window !== 'undefined' ? window.innerWidth : 400));
      window.setTimeout(() => onDismiss(n), 180);
    },
    [n, onDismiss]
  );

  useEffect(() => {
    const el = cardRef.current;
    if (!el || !enableSwipe) return undefined;

    const onStart = (event) => {
      const touch = event.touches[0];
      startX.current = touch.clientX;
      startY.current = touch.clientY;
      dragging.current = true;
      axis.current = '';
    };

    const onMove = (event) => {
      if (!dragging.current) return;
      const touch = event.touches[0];
      const dx = touch.clientX - startX.current;
      const dy = touch.clientY - startY.current;
      if (!axis.current && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
        axis.current = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      }
      if (axis.current !== 'x') return;
      event.preventDefault();
      setSwipeOffset(dx);
    };

    const onEnd = () => {
      if (!dragging.current) return;
      dragging.current = false;
      const dx = offsetRef.current;
      if (axis.current === 'x' && shouldDismissSwipe(dx, 0, SWIPE_THRESHOLD)) {
        finishDismiss(dx > 0 ? 1 : -1);
        return;
      }
      setSwipeOffset(0);
    };

    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchmove', onMove, { passive: false });
    el.addEventListener('touchend', onEnd);
    el.addEventListener('touchcancel', onEnd);
    return () => {
      el.removeEventListener('touchstart', onStart);
      el.removeEventListener('touchmove', onMove);
      el.removeEventListener('touchend', onEnd);
      el.removeEventListener('touchcancel', onEnd);
    };
  }, [enableSwipe, finishDismiss]);

  return (
    <div className="notif-swipe">
      <div
        className={`notif-swipe__hint${Math.abs(offset) > 24 ? ' is-visible' : ''}`}
        aria-hidden="true"
      >
        Clear
      </div>
      <div
        ref={cardRef}
        role="button"
        tabIndex={0}
        onClick={() => {
          if (Math.abs(offset) > 12 || exiting) return;
          onOpen(n);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onOpen(n);
          }
        }}
        className={`notif-swipe__card notif-row${unread ? ' is-unread' : ''}`}
        style={{
          transform: `translateX(${offset}px)`,
          opacity: exiting ? 0 : 1 - Math.min(0.45, Math.abs(offset) / 280),
          transition: dragging.current ? 'none' : 'transform 0.18s ease, opacity 0.18s ease',
          touchAction: enableSwipe ? 'pan-y' : 'auto',
        }}
      >
        <span className="notif-row__avatar" aria-hidden="true">
          {typeIcons[n.type] || '🔔'}
        </span>
        <span className="notif-row__body">
          <span className="notif-row__title">{n.title}</span>
          {n.message ? <span className="notif-row__message">{n.message}</span> : null}
          {n.type === 'MISSED_CALL' ? (
            <span className="notif-row__actions">
              {n.callPhone ? (
                <a
                  href={`tel:${n.callPhone}`}
                  className="notif-row__action"
                  onClick={(e) => e.stopPropagation()}
                >
                  Call
                </a>
              ) : null}
              {n.leadId ? (
                <Link
                  to={`/leads/${n.leadId}`}
                  className="notif-row__action"
                  onClick={(e) => e.stopPropagation()}
                >
                  Customer
                </Link>
              ) : null}
              {!n.handled ? (
                <button
                  type="button"
                  className="notif-row__action"
                  onClick={(e) => {
                    e.stopPropagation();
                    onHandled?.(n);
                  }}
                >
                  Handled
                </button>
              ) : null}
            </span>
          ) : null}
          <span className="notif-row__meta">
            {relativeTime(n.createdAt)}
            {TYPE_LABELS[n.type] ? ` · ${TYPE_LABELS[n.type]}` : ''}
          </span>
        </span>
        <span className="notif-row__side">
          {unread ? <span className="notif-row__dot" aria-label="Unread" /> : null}
          <button
            type="button"
            className="notif-row__clear"
            onClick={(event) => {
              event.stopPropagation();
              onDismiss(n);
            }}
          >
            Clear
          </button>
        </span>
      </div>
    </div>
  );
}

function InboxPanel({
  notifications,
  unreadCount,
  tab,
  onTab,
  loading,
  loadError,
  onMarkAllRead,
  onClearAll,
  onItemClick,
  onDismiss,
  onHandled,
  onClose,
  onToggleExpand,
  expanded,
  canExpand,
  typeIcons,
  enableSwipe,
  userName,
}) {
  const visible = filterInbox(notifications, tab, userName);
  const emptyCopy =
    tab === 'unread'
      ? 'No unread notifications.'
      : tab === 'mentions'
        ? 'No mentions for you.'
        : 'You’re all caught up';

  return (
    <div className="notif-inbox">
      <div className="notif-inbox__head">
        <h3 className="notif-inbox__title">Notifications</h3>
        <div className="notif-inbox__head-actions">
          {canExpand ? (
            <button
              type="button"
              className="notif-inbox__icon-btn"
              onClick={onToggleExpand}
              aria-label={expanded ? 'Collapse notifications' : 'Expand notifications'}
              aria-pressed={expanded}
            >
              <svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true">
                {expanded ? (
                  <path
                    d="M8 4.5H4.5V8M12 4.5h3.5V8M8 15.5H4.5V12M12 15.5h3.5V12"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ) : (
                  <path
                    d="M11.5 4.5H15.5V8.5M8.5 15.5H4.5V11.5M15.5 4.5 11 9M4.5 15.5 9 11"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
              </svg>
            </button>
          ) : null}
          <button
            type="button"
            className="notif-inbox__icon-btn"
            onClick={onClose}
            aria-label="Close notifications"
          >
            <svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true">
              <path
                d="M5 5l10 10M15 5 5 15"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      </div>

      <div className="notif-inbox__toolbar">
        <div className="notif-inbox__tabs" role="tablist" aria-label="Notification filters">
          {INBOX_TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              className={`notif-inbox__tab${tab === item.id ? ' is-on' : ''}`}
              onClick={() => onTab(item.id)}
            >
              {item.label}
              {item.id === 'all' && unreadCount > 0 ? (
                <span className="notif-inbox__count">{unreadCount > 99 ? '99+' : unreadCount}</span>
              ) : null}
            </button>
          ))}
        </div>
        <Link
          to="/settings"
          className="notif-inbox__icon-btn"
          aria-label="Notification settings"
          onClick={onClose}
        >
          <svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true">
            <path
              d="M8.4 2.4h3.2l.35 1.55 1.35.78 1.55-.5 1.6 1.6-.5 1.55.78 1.35 1.55.35v3.2l-1.55.35-.78 1.35.5 1.55-1.6 1.6-1.55-.5-1.35.78-.35 1.55H8.4l-.35-1.55-1.35-.78-1.55.5-1.6-1.6.5-1.55-.78-1.35L2.4 11.6V8.4l1.55-.35.78-1.35-.5-1.55 1.6-1.6 1.55.5 1.35-.78.35-1.55Z"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinejoin="round"
            />
            <circle cx="10" cy="10" r="2.15" stroke="currentColor" strokeWidth="1.25" />
          </svg>
        </Link>
      </div>

      <div className="notif-inbox__list">
        {loading ? (
          <p className="notif-inbox__status">Loading notifications…</p>
        ) : loadError ? (
          <p className="notif-inbox__status">{loadError}</p>
        ) : visible.length === 0 ? (
          <div className="notif-inbox__empty">
            <p className="notif-inbox__empty-title">{emptyCopy}</p>
            <p className="notif-inbox__empty-copy">
              New follow-ups, assignments, and alerts will appear here instantly.
            </p>
          </div>
        ) : (
          visible.map((n) => (
            <SwipeNoticeRow
              key={n.id}
              n={n}
              typeIcons={typeIcons}
              enableSwipe={enableSwipe}
              onOpen={onItemClick}
              onDismiss={onDismiss}
              onHandled={onHandled}
            />
          ))
        )}
      </div>

      {notifications.length > 0 ? (
        <div className="notif-inbox__foot">
          {unreadCount > 0 ? (
            <button type="button" className="notif-inbox__clear" onClick={onMarkAllRead}>
              Mark all read
            </button>
          ) : (
            <span />
          )}
          <button type="button" className="notif-inbox__clear" onClick={onClearAll}>
            Clear all
          </button>
        </div>
      ) : null}
    </div>
  );
}

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [tab, setTab] = useState('all');
  const [inbox, setInbox] = useState([]);
  const [inboxLoading, setInboxLoading] = useState(false);
  const [inboxError, setInboxError] = useState('');
  const [animateBell, setAnimateBell] = useState(false);
  const [anchor, setAnchor] = useState(null);
  const [attentionCount, setAttentionCount] = useState(0);
  const [clearing, setClearing] = useState(false);
  const btnRef = useRef(null);
  const prevUnread = useRef(0);
  const isMobile = useCompactInbox();
  const toast = useToast();
  const { user, isAdmin } = useAuth();
  const { notifications, unreadCount, markAllRead, handleNotificationClick, refresh, typeIcons } =
    useNotifications();

  useEffect(() => {
    if (!user) {
      setAttentionCount(0);
      return undefined;
    }
    if (!userCanAccessLeads(user)) {
      setAttentionCount(0);
      return undefined;
    }
    let cancelled = false;
    const loadAttention = async () => {
      try {
        const tasks = [followUpsApi.dashboard()];
        if (isAdmin) {
          tasks.unshift(leadsApi.list({ assignedToId: 'unassigned', limit: 1, page: 1 }));
        }
        const results = await Promise.all(tasks);
        let unassigned = 0;
        let fuPayload;
        if (isAdmin) {
          unassigned = results[0]?.data?.pagination?.total ?? 0;
          fuPayload = results[1]?.data?.data;
        } else {
          fuPayload = results[0]?.data?.data;
        }
        const due = (fuPayload?.today ?? 0) + (fuPayload?.missed ?? 0);
        if (!cancelled) setAttentionCount(unassigned + due);
      } catch {
        if (!cancelled) setAttentionCount(0);
      }
    };
    loadAttention();
    const timer = window.setInterval(loadAttention, 60000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [user, isAdmin]);

  /** Unread inbox first; desk attention only when inbox is empty. */
  const badgeCount = unreadCount > 0 ? unreadCount : attentionCount;

  const loadInbox = useCallback(async () => {
    setInboxLoading(true);
    setInboxError('');
    try {
      const res = await notificationsApi.list({ limit: 50 });
      setInbox(res.data.data || []);
    } catch {
      setInboxError(LOAD_ERROR);
    } finally {
      setInboxLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    void loadInbox();
    return undefined;
  }, [open, loadInbox, notifications]);

  const onItemClick = (n) => {
    setOpen(false);
    setInbox((prev) => prev.map((item) => (item.id === n.id ? { ...item, isRead: true } : item)));
    handleNotificationClick(n);
  };

  const onDismiss = useCallback(
    async (n) => {
      setInbox((prev) => prev.filter((item) => item.id !== n.id));
      try {
        await notificationsApi.remove(n.id);
        await refresh();
      } catch {
        toast.error(LOAD_ERROR);
        await loadInbox();
      }
    },
    [loadInbox, refresh, toast]
  );

  const onMarkAllRead = useCallback(async () => {
    if (clearing) return;
    setClearing(true);
    try {
      await markAllRead();
      setInbox((prev) => prev.map((item) => ({ ...item, isRead: true })));
      toast.success('Notifications cleared');
    } catch {
      toast.error(LOAD_ERROR);
    } finally {
      setClearing(false);
    }
  }, [clearing, markAllRead, toast]);

  const onClearAll = useCallback(async () => {
    if (clearing) return;
    setClearing(true);
    try {
      await notificationsApi.clearAll();
      setInbox([]);
      await refresh();
      toast.success('Notifications cleared');
    } catch {
      toast.error(LOAD_ERROR);
      await loadInbox();
    } finally {
      setClearing(false);
    }
  }, [clearing, loadInbox, refresh, toast]);

  useEffect(() => {
    if (unreadCount > prevUnread.current) {
      setAnimateBell(true);
      const timer = window.setTimeout(() => setAnimateBell(false), 900);
      prevUnread.current = unreadCount;
      return () => window.clearTimeout(timer);
    }
    prevUnread.current = unreadCount;
    return undefined;
  }, [unreadCount]);

  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open || isMobile || !btnRef.current) {
      setAnchor(null);
      return undefined;
    }
    const update = () => {
      const r = btnRef.current?.getBoundingClientRect();
      if (!r) return;
      setAnchor({
        top: r.bottom + 8,
        right: Math.max(8, window.innerWidth - r.right),
      });
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [open, isMobile, expanded]);

  useEffect(() => {
    if (!open) {
      setExpanded(false);
      setTab('all');
      return undefined;
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const panelProps = {
    notifications: inbox,
    unreadCount,
    tab,
    onTab: setTab,
    loading: inboxLoading && inbox.length === 0,
    loadError: inboxError,
    onMarkAllRead,
    onClearAll,
    onItemClick,
    onDismiss,
    onHandled: async (n) => {
      try {
        await notificationsApi.markHandled(n.id);
        await refresh();
        await loadInbox();
      } catch {
        /* ignore */
      }
    },
    onClose: () => setOpen(false),
    onToggleExpand: () => setExpanded((value) => !value),
    expanded,
    canExpand: !isMobile,
    typeIcons,
    enableSwipe: isMobile,
    userName: user?.name,
  };

  const portal =
    open &&
    createPortal(
      <>
        <div
          className="fixed inset-0 z-[200] bg-slate-950/40"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
        <div
          className={`notif-panel${isMobile ? ' notif-panel--mobile' : ''}${expanded ? ' is-expanded' : ''}`}
          style={
            isMobile
              ? undefined
              : {
                  top: expanded ? 8 : (anchor?.top ?? 72),
                  right: expanded ? 8 : (anchor?.right ?? 16),
                }
          }
          role="dialog"
          aria-modal="true"
          aria-label="Notifications"
        >
          <InboxPanel {...panelProps} />
        </div>
      </>,
      document.body
    );

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`topbar-tool${badgeCount > 0 ? ' is-hot' : ''}${animateBell ? ' is-ring' : ''}`}
        aria-label={
          unreadCount > 0
            ? `Notifications, ${unreadCount} unread`
            : attentionCount > 0
              ? `Notifications, ${attentionCount} need attention`
              : 'Notifications'
        }
        aria-expanded={open}
      >
        <svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true">
          <path
            d="M10 2.4a4.4 4.4 0 0 0-4.4 4.4v2.1c0 .5-.16.98-.46 1.38L4.2 11.7a1 1 0 0 0 .8 1.6h10a1 1 0 0 0 .8-1.6l-.94-1.42a2.3 2.3 0 0 1-.46-1.38V6.8A4.4 4.4 0 0 0 10 2.4Z"
            stroke="currentColor"
            strokeWidth="1.55"
            strokeLinejoin="round"
          />
          <path
            d="M8.2 14.6a1.8 1.8 0 0 0 3.6 0"
            stroke="currentColor"
            strokeWidth="1.55"
            strokeLinecap="round"
          />
        </svg>
        {badgeCount > 0 ? (
          <span className="topbar-tool__badge">{badgeCount > 99 ? '99+' : badgeCount}</span>
        ) : null}
      </button>
      {portal}
    </>
  );
}
