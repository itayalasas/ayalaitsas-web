import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import Logo from '../components/Logo';
import {
  authSystemConfigured,
  buildAuthSessionFromAccessToken,
  clearAuthSession,
  exchangeAuthCode,
  getMissingAuthSystemConfigKeys,
  saveAuthSession,
} from '../lib/authSystem';

type CallbackStatus = 'loading' | 'error';

export default function AuthCallbackPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<CallbackStatus>('loading');
  const [message, setMessage] = useState('Procesando autenticación...');

  useEffect(() => {
    let cancelled = false;

    const runCallback = async () => {
      if (!authSystemConfigured) {
        const missingConfigMessage = getMissingAuthSystemConfigKeys().join(', ');
        clearAuthSession();
        if (!cancelled) {
          setStatus('error');
          setMessage(`AuthSystem no está configurado. Faltan: ${missingConfigMessage}`);
        }
        return;
      }

      const params = new URLSearchParams(window.location.search);
      const code = params.get('code');
      const state = params.get('state');
      const applicationId = params.get('application_id') || params.get('app_id') || undefined;

      if (!code || (state && state !== 'authenticated')) {
        clearAuthSession();
        if (!cancelled) {
          setStatus('error');
          setMessage('Callback inválido. Vuelve a intentar iniciar sesión.');
        }
        return;
      }

      try {
        setMessage('Intercambiando código de autenticación...');
        const exchangeResponse = await exchangeAuthCode(code, applicationId);
        const exchangeData = exchangeResponse.data;
        const exchangeRecord = (exchangeData ?? null) as Record<string, unknown> | null;
        const accessToken =
          (typeof exchangeRecord?.access_token === 'string' && exchangeRecord.access_token) ||
          (typeof exchangeRecord?.accessToken === 'string' && exchangeRecord.accessToken) ||
          '';
        const refreshToken =
          (typeof exchangeRecord?.refresh_token === 'string' && exchangeRecord.refresh_token) ||
          (typeof exchangeRecord?.refreshToken === 'string' && exchangeRecord.refreshToken) ||
          null;

        if (!accessToken) {
          throw new Error('AuthSystem no devolvió access_token');
        }

        setMessage('Confirmando sesión...');
        const session = buildAuthSessionFromAccessToken(accessToken, refreshToken);

        if (!session) {
          throw new Error('La sesión no pudo ser reconstruida');
        }

        saveAuthSession(session);

        if (!cancelled) {
          setMessage('Sesión confirmada. Redirigiendo al panel...');
          window.location.replace('/admin');
        }
      } catch (error) {
        console.error('Auth callback error:', error);
        clearAuthSession();

        if (!cancelled) {
          setStatus('error');
          setMessage(
            error instanceof Error
              ? error.message
              : 'No se pudo completar la autenticación. Intenta de nuevo.'
          );
        }
      }
    };

    void runCallback();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-xl text-center">
        <div className="flex justify-center mb-6">
          <Logo className="h-16" />
        </div>

        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 shadow-2xl border border-white/20">
          {status === 'loading' ? (
            <>
              <div className="mx-auto w-16 h-16 rounded-full bg-cyan-500/20 flex items-center justify-center mb-5">
                <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
              </div>
              <h1 className="text-3xl font-bold text-white mb-3">Autenticando sesión</h1>
              <p className="text-gray-300">{message}</p>
            </>
          ) : (
            <>
              <div className="mx-auto w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center mb-5">
                <AlertTriangle className="w-8 h-8 text-red-400" />
              </div>
              <h1 className="text-3xl font-bold text-white mb-3">No pudimos completar el acceso</h1>
              <p className="text-gray-300 mb-6">{message}</p>
              <button
                onClick={() => navigate('/login')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-semibold hover:from-cyan-600 hover:to-blue-600 transition-all"
              >
                <CheckCircle2 className="w-5 h-5" />
                Volver al login
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
