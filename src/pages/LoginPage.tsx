import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, LogIn, ShieldCheck, UserPlus, AlertTriangle } from 'lucide-react';
import Logo from '../components/Logo';
import {
  authSystemConfigured,
  buildAuthLoginUrl,
  buildAuthRegisterUrl,
  getMissingAuthSystemConfigKeys,
} from '../lib/authSystem';

export default function LoginPage() {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const missingConfig = getMissingAuthSystemConfigKeys();

  const handleRedirect = (mode: 'login' | 'register') => {
    try {
      setError('');
      const targetUrl = mode === 'login' ? buildAuthLoginUrl() : buildAuthRegisterUrl();
      window.location.href = targetUrl;
    } catch (redirectError) {
      console.error('AuthSystem redirect error:', redirectError);
      setError(
        redirectError instanceof Error
          ? redirectError.message
          : 'No se pudo abrir AuthSystem. Revisa la configuración.'
      );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-6">
            <Logo className="h-16" />
          </div>
          <h1 className="text-4xl font-bold text-white mb-3">Acceso administrativo</h1>
          <p className="text-gray-300 text-lg max-w-xl mx-auto">
            La autenticación ahora vive en AuthSystem. Te redirigimos para iniciar sesión o crear tu cuenta
            con permisos, tenant y MFA gestionados de forma externa.
          </p>
        </div>

        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 shadow-2xl border border-white/20">
          {!authSystemConfigured && (
            <div className="mb-6 flex items-start gap-3 p-4 rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-100">
              <AlertTriangle className="w-5 h-5 mt-0.5 flex-shrink-0" />
              <div className="text-sm">
                <p className="font-semibold mb-1">AuthSystem no está configurado</p>
                <p className="text-amber-50/90">
                  Faltan: {missingConfig.join(', ')}. Configura esas variables en `.env` para habilitar el
                  acceso.
                </p>
              </div>
            </div>
          )}

          {error && (
            <div className="mb-6 flex items-start gap-3 p-4 rounded-xl border border-red-500/40 bg-red-500/15 text-red-100">
              <AlertTriangle className="w-5 h-5 mt-0.5 flex-shrink-0" />
              <p className="text-sm">{error}</p>
            </div>
          )}

          <div className="space-y-4">
            <button
              type="button"
              onClick={() => handleRedirect('login')}
              disabled={!authSystemConfigured}
              className="w-full flex items-center justify-center gap-3 px-6 py-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-semibold hover:from-cyan-600 hover:to-blue-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <LogIn className="w-5 h-5" />
              Iniciar sesión
            </button>

            <button
              type="button"
              onClick={() => handleRedirect('register')}
              disabled={!authSystemConfigured}
              className="w-full flex items-center justify-center gap-3 px-6 py-4 rounded-xl bg-white/10 border border-white/20 text-white font-semibold hover:bg-white/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <UserPlus className="w-5 h-5" />
              Crear cuenta
            </button>
          </div>

          <div className="mt-6 grid gap-3 text-sm text-gray-300">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              Credenciales, roles, permisos y MFA quedan en AuthSystem.
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              Después del login volverás a la ruta de callback definida en `.env`.
            </div>
          </div>

          <div className="mt-8 text-center">
            <button
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-2 text-cyan-400 hover:text-cyan-300 text-sm transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Volver al sitio principal
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
