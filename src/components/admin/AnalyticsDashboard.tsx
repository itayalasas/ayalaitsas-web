import { useEffect, useMemo, useState } from 'react';
import { BarChart3, MousePointerClick, Timer, Users, RefreshCcw } from 'lucide-react';
import { neonDb } from '../../lib/neonDatabase';

interface AnalyticsSession {
  session_id: string;
  visitor_id: string;
  started_at: string;
  ended_at: string | null;
  connected_seconds: number;
  landing_page: string | null;
  ip_address: string | null;
  country_code: string | null;
  country_name: string | null;
}

interface AnalyticsEvent {
  id: string;
  session_id: string;
  event_type: string;
  module_key: string | null;
  path: string | null;
  label: string | null;
  created_at: string;
}

function formatSeconds(seconds: number) {
  if (!seconds) return '0s';
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  if (minutes === 0) return `${remainingSeconds}s`;
  return `${minutes}m ${remainingSeconds}s`;
}

export default function AnalyticsDashboard() {
  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<AnalyticsSession[]>([]);
  const [events, setEvents] = useState<AnalyticsEvent[]>([]);

  const loadAnalytics = async () => {
    try {
      setLoading(true);

      const fromDate = new Date();
      fromDate.setDate(fromDate.getDate() - 30);

      const [sessionsResult, eventsResult] = await Promise.all([
        neonDb.select<AnalyticsSession>('site_analytics_sessions', {
          select: 'session_id, visitor_id, started_at, ended_at, connected_seconds, landing_page, ip_address, country_code, country_name',
          filters: [{ column: 'started_at', op: 'gte', value: fromDate.toISOString() }],
          order: { column: 'started_at', ascending: false },
        }),
        neonDb.select<AnalyticsEvent>('site_analytics_events', {
          select: 'id, session_id, event_type, module_key, path, label, created_at',
          filters: [{ column: 'created_at', op: 'gte', value: fromDate.toISOString() }],
          order: { column: 'created_at', ascending: false },
        }),
      ]);

      if (sessionsResult.error) throw sessionsResult.error;
      if (eventsResult.error) throw eventsResult.error;

      setSessions((sessionsResult.data as AnalyticsSession[]) || []);
      setEvents((eventsResult.data as AnalyticsEvent[]) || []);
    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAnalytics();

    const interval = window.setInterval(() => {
      void loadAnalytics();
    }, 30000);

    return () => {
      window.clearInterval(interval);
    };
  }, []);

  const todayIso = new Date().toISOString().slice(0, 10);

  const metrics = useMemo(() => {
    const totalVisits = sessions.length;
    const uniqueVisitors = new Set(sessions.map((session) => session.visitor_id)).size;
    const todayVisits = sessions.filter((session) => session.started_at.slice(0, 10) === todayIso).length;

    const avgConnectionSeconds = sessions.length
      ? Math.round(sessions.reduce((sum, session) => sum + (session.connected_seconds || 0), 0) / sessions.length)
      : 0;

    const totalInteractions = events.filter((event) => event.event_type !== 'page_view').length;

    return {
      totalVisits,
      uniqueVisitors,
      todayVisits,
      avgConnectionSeconds,
      totalInteractions,
    };
  }, [events, sessions, todayIso]);

  const moduleStats = useMemo(() => {
    const grouped = events.reduce<Record<string, number>>((acc, event) => {
      const key = event.module_key || 'sin_modulo';
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});

    return Object.entries(grouped)
      .map(([module, count]) => ({ module, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [events]);

  const entryPages = useMemo(() => {
    const grouped = sessions.reduce<Record<string, number>>((acc, session) => {
      const page = session.landing_page || '/';
      acc[page] = (acc[page] || 0) + 1;
      return acc;
    }, {});

    return Object.entries(grouped)
      .map(([page, count]) => ({ page, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [sessions]);

  const countries = useMemo(() => {
    const grouped = sessions.reduce<Record<string, number>>((acc, session) => {
      const country = session.country_name || session.country_code || 'Desconocido';
      acc[country] = (acc[country] || 0) + 1;
      return acc;
    }, {});

    return Object.entries(grouped)
      .map(([country, count]) => ({ country, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [sessions]);

  const latestConnections = useMemo(() => sessions.slice(0, 12), [sessions]);

  const recentEvents = useMemo(() => events.slice(0, 20), [events]);

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="text-white space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Dashboard de Analítica</h2>
          <p className="text-sm text-gray-300 mt-1">Visitas, interacciones y comportamiento por módulos (últimos 30 días)</p>
        </div>
        <button
          onClick={loadAnalytics}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-all"
        >
          <RefreshCcw className="w-4 h-4" />
          Actualizar
        </button>
      </div>

      <div className="grid md:grid-cols-2 xl:grid-cols-5 gap-4">
        <div className="bg-white/5 border border-white/10 rounded-xl p-4">
          <div className="flex items-center gap-2 text-cyan-300 mb-2"><Users className="w-4 h-4" /> Visitas totales</div>
          <p className="text-2xl font-bold">{metrics.totalVisits}</p>
        </div>
        <div className="bg-white/5 border border-white/10 rounded-xl p-4">
          <div className="flex items-center gap-2 text-cyan-300 mb-2"><BarChart3 className="w-4 h-4" /> Visitantes únicos</div>
          <p className="text-2xl font-bold">{metrics.uniqueVisitors}</p>
        </div>
        <div className="bg-white/5 border border-white/10 rounded-xl p-4">
          <div className="flex items-center gap-2 text-cyan-300 mb-2"><Users className="w-4 h-4" /> Visitas hoy</div>
          <p className="text-2xl font-bold">{metrics.todayVisits}</p>
        </div>
        <div className="bg-white/5 border border-white/10 rounded-xl p-4">
          <div className="flex items-center gap-2 text-cyan-300 mb-2"><MousePointerClick className="w-4 h-4" /> Interacciones</div>
          <p className="text-2xl font-bold">{metrics.totalInteractions}</p>
        </div>
        <div className="bg-white/5 border border-white/10 rounded-xl p-4">
          <div className="flex items-center gap-2 text-cyan-300 mb-2"><Timer className="w-4 h-4" /> Tiempo prom.</div>
          <p className="text-2xl font-bold">{formatSeconds(metrics.avgConnectionSeconds)}</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white/5 border border-white/10 rounded-xl p-5">
          <h3 className="text-lg font-semibold mb-4">Módulos más visitados/interactuados</h3>
          <div className="space-y-2">
            {moduleStats.length === 0 ? (
              <p className="text-gray-400 text-sm">Sin datos aún.</p>
            ) : (
              moduleStats.map((item) => (
                <div key={item.module} className="flex items-center justify-between bg-white/5 rounded-lg px-3 py-2">
                  <span className="uppercase text-sm text-gray-200">{item.module}</span>
                  <span className="text-cyan-300 font-semibold">{item.count}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-xl p-5">
          <h3 className="text-lg font-semibold mb-4">Páginas de entrada</h3>
          <div className="space-y-2">
            {entryPages.length === 0 ? (
              <p className="text-gray-400 text-sm">Sin datos aún.</p>
            ) : (
              entryPages.map((item) => (
                <div key={item.page} className="flex items-center justify-between bg-white/5 rounded-lg px-3 py-2">
                  <span className="text-sm text-gray-200">{item.page}</span>
                  <span className="text-cyan-300 font-semibold">{item.count}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white/5 border border-white/10 rounded-xl p-5">
          <h3 className="text-lg font-semibold mb-4">Países de origen</h3>
          <div className="space-y-2">
            {countries.length === 0 ? (
              <p className="text-gray-400 text-sm">Sin datos aún.</p>
            ) : (
              countries.map((item) => (
                <div key={item.country} className="flex items-center justify-between bg-white/5 rounded-lg px-3 py-2">
                  <span className="text-sm text-gray-200">{item.country}</span>
                  <span className="text-cyan-300 font-semibold">{item.count}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-xl p-5">
          <h3 className="text-lg font-semibold mb-4">Últimas conexiones (IP / país)</h3>
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {latestConnections.length === 0 ? (
              <p className="text-gray-400 text-sm">Sin conexiones registradas todavía.</p>
            ) : (
              latestConnections.map((session) => (
                <div key={session.session_id} className="bg-white/5 rounded-lg px-3 py-2 text-sm">
                  <div className="flex justify-between text-gray-200">
                    <span>{session.ip_address || 'IP no disponible'}</span>
                    <span className="text-cyan-300">{session.country_name || session.country_code || 'Desconocido'}</span>
                  </div>
                  <div className="text-xs text-gray-400 mt-1">{new Date(session.started_at).toLocaleString('es-ES')}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="bg-white/5 border border-white/10 rounded-xl p-5">
        <h3 className="text-lg font-semibold mb-4">Actividad reciente</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-300 border-b border-white/10">
                <th className="py-2 pr-4">Fecha</th>
                <th className="py-2 pr-4">Evento</th>
                <th className="py-2 pr-4">Módulo</th>
                <th className="py-2 pr-4">Etiqueta</th>
                <th className="py-2">Ruta</th>
              </tr>
            </thead>
            <tbody>
              {recentEvents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-4 text-gray-400">Sin actividad registrada todavía.</td>
                </tr>
              ) : (
                recentEvents.map((event) => (
                  <tr key={event.id} className="border-b border-white/5 text-gray-200">
                    <td className="py-2 pr-4">{new Date(event.created_at).toLocaleString('es-ES')}</td>
                    <td className="py-2 pr-4 uppercase">{event.event_type}</td>
                    <td className="py-2 pr-4 uppercase">{event.module_key || '-'}</td>
                    <td className="py-2 pr-4">{event.label || '-'}</td>
                    <td className="py-2">{event.path || '-'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
