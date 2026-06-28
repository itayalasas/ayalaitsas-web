import { useEffect, useState } from 'react';
import { X, Send, CheckCircle, AlertCircle } from 'lucide-react';
import { sendContactToGateway } from '../lib/apiGateway';
import { neonDb } from '../lib/neonDatabase';
import TurnstileWidget from './TurnstileWidget';

interface ApplicationInterestModalProps {
  isOpen: boolean;
  appTitle: string;
  onClose: () => void;
}

interface FormData {
  name: string;
  email: string;
  phone: string;
  company: string;
  message: string;
}

export default function ApplicationInterestModal({ isOpen, appTitle, onClose }: ApplicationInterestModalProps) {
  const MIN_FILL_TIME_MS = 1500;
  const turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY;
  const [formData, setFormData] = useState<FormData>({
    name: '',
    email: '',
    phone: '',
    company: '',
    message: '',
  });
  const [honeypot, setHoneypot] = useState('');
  const [formLoadedAt, setFormLoadedAt] = useState<number>(Date.now());
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaResetCounter, setCaptchaResetCounter] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('Ocurrió un error al enviar la solicitud.');

  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleEscape);

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) {
      setSubmitStatus('idle');
      setIsSubmitting(false);
      setErrorMessage('Ocurrió un error al enviar la solicitud.');
      setHoneypot('');
      setCaptchaToken(null);
    } else {
      setFormLoadedAt(Date.now());
    }
  }, [isOpen]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (honeypot.trim().length > 0) {
      return;
    }

    if (Date.now() - formLoadedAt < MIN_FILL_TIME_MS) {
      setErrorMessage('Verificación de seguridad no superada. Intenta de nuevo en unos segundos.');
      setSubmitStatus('error');
      return;
    }

    if (turnstileSiteKey && !captchaToken) {
      setErrorMessage('Completa la verificación de seguridad para continuar.');
      setSubmitStatus('error');
      return;
    }

    setIsSubmitting(true);
    setSubmitStatus('idle');
    setErrorMessage('Ocurrió un error al enviar la solicitud.');

    const fullMessage = `Interés en la aplicación: ${appTitle}\n\n${formData.message}`;

    let apiSyncStatus = 'pending';
    let apiErrorMessage = null;

    try {
      const gatewayResult = await sendContactToGateway({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        company: formData.company,
        message: fullMessage,
        turnstileToken: captchaToken || undefined,
      });

      apiSyncStatus = gatewayResult.skipped ? 'pending' : 'success';
    } catch (apiError: unknown) {
      console.error('Error sending app interest to API Gateway:', apiError);
      apiSyncStatus = 'failed';
      apiErrorMessage = apiError instanceof Error ? apiError.message : 'Error desconocido';
    }

    try {
      const { error } = await neonDb.insert('contact_messages', [
        {
          name: formData.name,
          email: formData.email,
          phone: formData.phone || null,
          company: formData.company || null,
          message: fullMessage,
          status: 'new',
          api_sync_status: apiSyncStatus,
          api_sync_attempts: 1,
          last_sync_attempt: new Date().toISOString(),
          api_error_message: apiErrorMessage,
        },
      ]);

      if (error) throw error;

      setSubmitStatus('success');
      setFormData({
        name: '',
        email: '',
        phone: '',
        company: '',
        message: '',
      });
      setHoneypot('');
      setFormLoadedAt(Date.now());
      setCaptchaToken(null);
      setCaptchaResetCounter((prev) => prev + 1);

      setTimeout(() => {
        onClose();
      }, 1200);
    } catch (error: unknown) {
      console.error('Error sending app interest:', error);
      if (apiSyncStatus === 'success') {
        setSubmitStatus('success');
        setTimeout(() => {
          onClose();
        }, 1200);
      } else {
        setSubmitStatus('error');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm"
        onClick={onClose}
        aria-label="Cerrar modal"
      />

      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 border border-white/20 p-6 md:p-8 text-white">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h3 className="text-2xl font-bold">Solicitar información</h3>
            <p className="text-gray-300 text-sm mt-1">Aplicación: {appTitle}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-all"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label htmlFor="app_website" className="sr-only">Sitio web</label>
          <input
            type="text"
            id="app_website"
            name="app_website"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            className="absolute -left-[9999px] h-0 w-0 opacity-0 pointer-events-none"
          />

          <div className="grid md:grid-cols-2 gap-4">
            <input
              type="text"
              name="name"
              required
              value={formData.name}
              onChange={handleChange}
              className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500"
              placeholder="Nombre completo *"
            />
            <input
              type="email"
              name="email"
              required
              value={formData.email}
              onChange={handleChange}
              className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500"
              placeholder="Email *"
            />
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <input
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500"
              placeholder="Teléfono"
            />
            <input
              type="text"
              name="company"
              value={formData.company}
              onChange={handleChange}
              className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500"
              placeholder="Empresa"
            />
          </div>

          <textarea
            name="message"
            required
            rows={5}
            value={formData.message}
            onChange={handleChange}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 resize-none"
            placeholder="Cuéntanos qué te interesa de esta aplicación y cómo te gustaría implementarla *"
          />

          <TurnstileWidget
            siteKey={turnstileSiteKey || ''}
            onTokenChange={setCaptchaToken}
            resetCounter={captchaResetCounter}
          />

          {submitStatus === 'success' && (
            <div className="flex items-center gap-2 p-3 bg-green-500/20 border border-green-500/40 rounded-lg text-green-300 text-sm">
              <CheckCircle className="w-4 h-4" />
              Solicitud enviada correctamente.
            </div>
          )}

          {submitStatus === 'error' && (
            <div className="flex items-center gap-2 p-3 bg-red-500/20 border border-red-500/40 rounded-lg text-red-300 text-sm">
              <AlertCircle className="w-4 h-4" />
              {errorMessage}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-gradient-to-r from-cyan-500 to-blue-500 text-white px-6 py-3 rounded-lg font-semibold hover:from-cyan-600 hover:to-blue-600 transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Enviando solicitud...
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                Enviar solicitud
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
