import { useEffect, useRef } from 'react';
import { neonDb } from '../lib/neonDatabase';

interface AnalyticsEventInput {
  eventType: string;
  moduleKey?: string;
  label?: string;
  metadata?: Record<string, unknown>;
}

interface UseSiteAnalyticsOptions {
  pageKey: string;
  sectionIds?: string[];
}

const VISITOR_STORAGE_KEY = 'ayala_visitor_id';
const SESSION_STORAGE_KEY = 'ayala_session_id';
const SESSION_STARTED_FLAG = 'ayala_session_started';
const SESSION_STARTED_AT = 'ayala_session_started_at';
const ANALYTICS_SESSION_START_URL = import.meta.env.VITE_ANALYTICS_SESSION_START_URL;

function safeUUID() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }

  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0;
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

function getVisitorId() {
  const current = localStorage.getItem(VISITOR_STORAGE_KEY);
  if (current) return current;

  const newId = safeUUID();
  localStorage.setItem(VISITOR_STORAGE_KEY, newId);
  return newId;
}

function getSessionId() {
  const current = sessionStorage.getItem(SESSION_STORAGE_KEY);
  if (current) return current;

  const newId = safeUUID();
  sessionStorage.setItem(SESSION_STORAGE_KEY, newId);
  return newId;
}

function getSessionStartedAt() {
  const stored = sessionStorage.getItem(SESSION_STARTED_AT);
  if (stored) return Number(stored);

  const now = Date.now();
  sessionStorage.setItem(SESSION_STARTED_AT, String(now));
  return now;
}

async function startAnalyticsSession(payload: {
  session_id: string;
  visitor_id: string;
  landing_page: string;
  user_agent: string;
  referrer: string | null;
  is_authenticated: boolean;
  user_id: string | null;
  started_at: string;
}) {
  if (ANALYTICS_SESSION_START_URL) {
    try {
      const response = await fetch(ANALYTICS_SESSION_START_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const responseBody = await response.json().catch(() => null);

      if (response.ok && (!responseBody || responseBody.success !== false)) {
        return;
      }

      console.warn('analytics-session-start returned a non-ok response, falling back to Neon:', responseBody);
    } catch (error) {
      console.warn('analytics-session-start request failed, falling back to Neon:', error);
    }
  }

  const { error } = await neonDb.upsert(
    'site_analytics_sessions',
    [
      {
        ...payload,
        last_activity_at: new Date().toISOString(),
        connected_seconds: 0,
        ip_address: null,
        country_code: null,
        country_name: null,
      },
    ],
    'session_id'
  );

  if (error) {
    throw error;
  }
}

export function useSiteAnalytics({ pageKey, sectionIds = [] }: UseSiteAnalyticsOptions) {
  const viewedSectionsRef = useRef<Set<string>>(new Set());
  const sessionIdRef = useRef<string | null>(null);
  const visitorIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (window.location.pathname.startsWith('/admin') || window.location.pathname.startsWith('/login')) {
      return;
    }

    let isMounted = true;

    const startSession = async () => {
      try {
        const visitorId = getVisitorId();
        const sessionId = getSessionId();
        const startedAt = getSessionStartedAt();

        visitorIdRef.current = visitorId;
        sessionIdRef.current = sessionId;

        if (!sessionStorage.getItem(SESSION_STARTED_FLAG)) {
          await startAnalyticsSession({
            session_id: sessionId,
            visitor_id: visitorId,
            landing_page: window.location.pathname,
            user_agent: navigator.userAgent,
            referrer: document.referrer || null,
            is_authenticated: false,
            user_id: null,
            started_at: new Date(startedAt).toISOString(),
          });

          sessionStorage.setItem(SESSION_STARTED_FLAG, '1');
          sessionStorage.setItem(SESSION_STARTED_AT, String(startedAt));
        }

        await trackEvent({ eventType: 'page_view', moduleKey: pageKey, label: window.location.pathname });
      } catch (error) {
        console.error('Analytics session start failed:', error);
      }
    };

    const trackEvent = async ({ eventType, moduleKey, label, metadata }: AnalyticsEventInput) => {
      const sessionId = sessionIdRef.current || getSessionId();
      const visitorId = visitorIdRef.current || getVisitorId();

      await neonDb.insert('site_analytics_events', [
        {
          session_id: sessionId,
          visitor_id: visitorId,
          event_type: eventType,
          module_key: moduleKey || null,
          path: window.location.pathname,
          label: label || null,
          metadata: metadata || {},
        },
      ]);
    };

    const updateHeartbeat = async (endSession = false) => {
      const sessionId = sessionIdRef.current;
      if (!sessionId) return;

      const startedAt = getSessionStartedAt();
      const connectedSeconds = Math.max(1, Math.floor((Date.now() - startedAt) / 1000));

      await neonDb.update(
        'site_analytics_sessions',
        [{ column: 'session_id', op: 'eq', value: sessionId }],
        {
          last_activity_at: new Date().toISOString(),
          connected_seconds: connectedSeconds,
          ended_at: endSession ? new Date().toISOString() : null,
        }
      );
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        void updateHeartbeat(true);
      }
    };

    const handleBeforeUnload = () => {
      void updateHeartbeat(true);
    };

    const handleTrackedClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      const tracked = target?.closest('[data-analytics-action]') as HTMLElement | null;
      if (!tracked) return;

      const action = tracked.getAttribute('data-analytics-action') || 'click';
      const moduleKey = tracked.getAttribute('data-analytics-module') || undefined;
      const label = tracked.getAttribute('data-analytics-label') || tracked.textContent?.trim() || undefined;

      void trackEvent({
        eventType: action,
        moduleKey,
        label,
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;

          const sectionId = entry.target.getAttribute('id');
          if (!sectionId || viewedSectionsRef.current.has(sectionId)) return;

          viewedSectionsRef.current.add(sectionId);
          void trackEvent({
            eventType: 'module_view',
            moduleKey: sectionId,
            label: sectionId,
          });
        });
      },
      { threshold: 0.45 }
    );

    const heartbeat = window.setInterval(() => {
      void updateHeartbeat(false);
    }, 20000);

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('click', handleTrackedClick);

    void startSession();

    sectionIds.forEach((id) => {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    });

    return () => {
      if (!isMounted) return;
      isMounted = false;

      window.clearInterval(heartbeat);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('click', handleTrackedClick);
      observer.disconnect();
      void updateHeartbeat(true);
    };
  }, [pageKey, sectionIds]);
}
