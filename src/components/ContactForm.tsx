import { useEffect, useState } from 'react';
import { Send, CheckCircle, AlertCircle } from 'lucide-react';
import { sendContactToGateway } from '../lib/apiGateway';
import { neonDb } from '../lib/neonDatabase';
import TurnstileWidget from './TurnstileWidget';

interface FormData {
  name: string;
  email: string;
  phone: string;
  company: string;
  message: string;
}

export default function ContactForm() {
  const MIN_FILL_TIME_MS = 1500;
  const turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY;
  const [formData, setFormData] = useState<FormData>({
    name: '',
    email: '',
    phone: '',
    company: '',
    message: ''
  });
  const [honeypot, setHoneypot] = useState('');
  const [formLoadedAt, setFormLoadedAt] = useState<number>(Date.now());
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaResetCounter, setCaptchaResetCounter] = useState(0);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('Hubo un problema al enviar tu consulta. Por favor intenta de nuevo.');

  useEffect(() => {
    setFormLoadedAt(Date.now());
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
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
    setErrorMessage('Hubo un problema al enviar tu consulta. Por favor intenta de nuevo.');

    let apiSyncStatus = 'pending';
    let apiErrorMessage = null;

    try {
      const gatewayResult = await sendContactToGateway({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        company: formData.company,
        message: formData.message,
        turnstileToken: captchaToken || undefined,
      });

      apiSyncStatus = gatewayResult.skipped ? 'pending' : 'success';
    } catch (apiError: unknown) {
      console.error('Error sending to API Gateway:', apiError);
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
          message: formData.message,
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
        message: ''
      });
      setHoneypot('');
      setFormLoadedAt(Date.now());
      setCaptchaToken(null);
      setCaptchaResetCounter((prev) => prev + 1);

      setTimeout(() => {
        setSubmitStatus('idle');
      }, 5000);
    } catch (error: unknown) {
      console.error('Error submitting form:', error);
      if (apiSyncStatus === 'success') {
        setSubmitStatus('success');
        setFormData({
          name: '',
          email: '',
          phone: '',
          company: '',
          message: ''
        });
        setHoneypot('');
        setFormLoadedAt(Date.now());
        setCaptchaToken(null);
        setCaptchaResetCounter((prev) => prev + 1);

        setTimeout(() => {
          setSubmitStatus('idle');
        }, 5000);
      } else {
        setSubmitStatus('error');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-200 mb-2">
              Nombre completo *
            </label>
            <input
              type="text"
              id="name"
              name="name"
              required
              value={formData.name}
              onChange={handleChange}
              className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
              placeholder="Tu nombre y apellido"
            />
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-200 mb-2">
              Correo electrónico *
            </label>
            <input
              type="email"
              id="email"
              name="email"
              required
              value={formData.email}
              onChange={handleChange}
              className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
              placeholder="nombre@empresa.com"
            />
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <label htmlFor="phone" className="block text-sm font-medium text-gray-200 mb-2">
              Teléfono
            </label>
            <input
              type="tel"
              id="phone"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
              placeholder="+598 92 519 111"
            />
          </div>

          <div>
            <label htmlFor="company" className="block text-sm font-medium text-gray-200 mb-2">
              Empresa / organización
            </label>
            <input
              type="text"
              id="company"
              name="company"
              value={formData.company}
              onChange={handleChange}
              className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all"
              placeholder="Nombre de tu empresa"
            />
          </div>
        </div>

        <div>
          <label htmlFor="website" className="sr-only">Sitio web</label>
          <input
            type="text"
            id="website"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            className="absolute -left-[9999px] h-0 w-0 opacity-0 pointer-events-none"
          />

          <label htmlFor="message" className="block text-sm font-medium text-gray-200 mb-2">
            Cuéntanos qué necesitas *
          </label>
          <textarea
            id="message"
            name="message"
            required
            value={formData.message}
            onChange={handleChange}
            rows={6}
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent transition-all resize-none"
            placeholder="Describe tu proyecto, integración o necesidad..."
          />
        </div>

        <TurnstileWidget
          siteKey={turnstileSiteKey || ''}
          onTokenChange={setCaptchaToken}
          resetCounter={captchaResetCounter}
        />

        {submitStatus === 'success' && (
          <div className="flex items-center gap-3 p-4 bg-green-500/20 border border-green-500/50 rounded-lg">
            <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />
            <p className="text-green-400 text-sm">
              ¡Consulta enviada! Te contactaremos pronto.
            </p>
          </div>
        )}

        {submitStatus === 'error' && (
          <div className="flex items-center gap-3 p-4 bg-red-500/20 border border-red-500/50 rounded-lg">
            <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
            <p className="text-red-400 text-sm">
              {errorMessage}
            </p>
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-gradient-to-r from-cyan-500 to-blue-500 text-white px-8 py-4 rounded-lg font-semibold hover:from-cyan-600 hover:to-blue-600 transition-all hover:scale-105 shadow-xl disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center gap-2"
        >
          {isSubmitting ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Enviando...
            </>
          ) : (
            <>
              <Send className="w-5 h-5" />
              Enviar consulta
            </>
          )}
        </button>
      </form>
    </div>
  );
}
