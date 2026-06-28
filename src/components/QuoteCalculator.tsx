import { useState } from 'react';
import { ArrowRight, ArrowLeft, Calculator, CheckCircle, Sparkles } from 'lucide-react';
import { sendQuotationToGateway } from '../lib/apiGateway';
import { neonDb } from '../lib/neonDatabase';
import {
  projectTypes,
  features,
  designLevels,
  timelines,
  calculateQuote,
  type QuoteResult
} from '../lib/quoteCalculator';

interface ContactInfo {
  name: string;
  email: string;
  company: string;
  phone: string;
  notes: string;
}

export default function QuoteCalculator() {
  const [step, setStep] = useState(1);
  const [projectType, setProjectType] = useState('');
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([]);
  const [designLevel, setDesignLevel] = useState('');
  const [timeline, setTimeline] = useState('');
  const [contactInfo, setContactInfo] = useState<ContactInfo>({
    name: '',
    email: '',
    company: '',
    phone: '',
    notes: ''
  });
  const [quoteResult, setQuoteResult] = useState<QuoteResult | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const totalSteps = 5;

  const toggleFeature = (featureId: string) => {
    setSelectedFeatures(prev =>
      prev.includes(featureId)
        ? prev.filter(f => f !== featureId)
        : [...prev, featureId]
    );
  };

  const handleNext = () => {
    if (step === 4) {
      const result = calculateQuote(projectType, selectedFeatures, designLevel, timeline);
      setQuoteResult(result);
    }
    setStep(prev => Math.min(prev + 1, totalSteps));
  };

  const handleBack = () => {
    setStep(prev => Math.max(prev - 1, 1));
  };

  const canProceed = () => {
    switch (step) {
      case 1: return projectType !== '';
      case 2: return true;
      case 3: return designLevel !== '';
      case 4: return timeline !== '';
      case 5: return contactInfo.name && contactInfo.email;
      default: return false;
    }
  };

  const handleSubmit = async () => {
    if (!quoteResult) return;

    setIsSubmitting(true);
    try {
      const quotationData = {
        name: contactInfo.name,
        email: contactInfo.email,
        company: contactInfo.company || null,
        phone: contactInfo.phone || null,
        project_type: projectType,
        features: selectedFeatures,
        design_level: designLevel,
        timeline: timeline,
        estimated_price_min: quoteResult.priceMin,
        estimated_price_max: quoteResult.priceMax,
        estimated_weeks: quoteResult.weeks,
        notes: contactInfo.notes || null,
        status: 'pending'
      };

      const { error } = await neonDb.insert('quotations', [quotationData]);

      if (error) throw error;

      const gatewayResult = await sendQuotationToGateway({
        name: contactInfo.name,
        email: contactInfo.email,
        phone: contactInfo.phone,
        company: contactInfo.company,
        notes: contactInfo.notes,
        projectType: projectType,
        selectedFeatures: selectedFeatures,
        designLevel: designLevel,
        timeline: timeline,
        priceMin: quoteResult.priceMin,
        priceMax: quoteResult.priceMax,
        weeks: quoteResult.weeks
      });

      if (gatewayResult.skipped) {
        console.info('Quotation stored in Neon. CRM gateway sync was skipped because it is not configured.');
      }

      setSubmitSuccess(true);
    } catch (error) {
      console.error('Error submitting quotation:', error);
      alert('Hubo un error al enviar tu cotización. Por favor intenta de nuevo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 0
    }).format(price);
  };

  if (submitSuccess) {
    return (
      <div className="max-w-2xl mx-auto text-center py-12">
        <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle className="w-10 h-10 text-green-400" />
        </div>
        <h3 className="text-3xl font-bold text-white mb-4">
          ¡Cotización Recibida!
        </h3>
        <p className="text-xl text-gray-300 mb-8">
          Gracias por tu interés. Nuestro equipo revisará tu cotización y te contactará pronto.
        </p>
        {quoteResult && (
          <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl p-8 mb-6">
            <h4 className="text-lg font-semibold text-cyan-400 mb-4">Tu Estimación</h4>
            <div className="text-4xl font-bold text-white mb-2">
              {formatPrice(quoteResult.priceMin)} - {formatPrice(quoteResult.priceMax)}
            </div>
            <div className="text-gray-300">
              Tiempo estimado: {quoteResult.weeks} semanas
            </div>
          </div>
        )}
        <button
          onClick={() => window.location.reload()}
          className="text-cyan-400 hover:text-cyan-300 transition-colors"
        >
          Hacer otra cotización
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          {[1, 2, 3, 4, 5].map((s) => (
            <div key={s} className="flex items-center flex-1">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-all ${
                  s <= step
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white'
                    : 'bg-white/10 text-gray-400'
                }`}
              >
                {s}
              </div>
              {s < 5 && (
                <div
                  className={`flex-1 h-1 mx-2 transition-all ${
                    s < step ? 'bg-gradient-to-r from-cyan-500 to-blue-500' : 'bg-white/10'
                  }`}
                />
              )}
            </div>
          ))}
        </div>
        <div className="text-center">
          <h3 className="text-2xl font-bold text-white mb-2">
            {step === 1 && 'Tipo de Proyecto'}
            {step === 2 && 'Funcionalidades'}
            {step === 3 && 'Nivel de Diseño'}
            {step === 4 && 'Timeline'}
            {step === 5 && 'Información de Contacto'}
          </h3>
          <p className="text-gray-400">Paso {step} de {totalSteps}</p>
        </div>
      </div>

      <div className="bg-white/5 backdrop-blur-sm border border-white/20 rounded-xl p-8 min-h-[400px]">
        {step === 1 && (
          <div className="space-y-4">
            {projectTypes.map((type) => (
              <button
                key={type.id}
                onClick={() => setProjectType(type.id)}
                className={`w-full text-left p-6 rounded-xl border-2 transition-all hover:scale-[1.02] ${
                  projectType === type.id
                    ? 'border-cyan-500 bg-cyan-500/10'
                    : 'border-white/20 bg-white/5 hover:border-white/40'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h4 className="text-xl font-bold text-white mb-2">{type.name}</h4>
                    <p className="text-gray-400 mb-3">{type.description}</p>
                    <div className="flex gap-4 text-sm">
                      <span className="text-cyan-400">
                        Desde {formatPrice(type.basePrice)}
                      </span>
                      <span className="text-gray-500">•</span>
                      <span className="text-gray-400">
                        ~{type.baseWeeks} semanas
                      </span>
                    </div>
                  </div>
                  {projectType === type.id && (
                    <CheckCircle className="w-6 h-6 text-cyan-400 flex-shrink-0 ml-4" />
                  )}
                </div>
              </button>
            ))}
          </div>
        )}

        {step === 2 && (
          <div>
            <p className="text-gray-300 mb-6">
              Selecciona las funcionalidades que necesitas (opcional)
            </p>
            <div className="grid md:grid-cols-2 gap-4">
              {features.map((feature) => (
                <button
                  key={feature.id}
                  onClick={() => toggleFeature(feature.id)}
                  className={`text-left p-4 rounded-lg border transition-all hover:scale-[1.02] ${
                    selectedFeatures.includes(feature.id)
                      ? 'border-cyan-500 bg-cyan-500/10'
                      : 'border-white/20 bg-white/5 hover:border-white/40'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h5 className="font-semibold text-white mb-1">{feature.name}</h5>
                      <p className="text-sm text-gray-400 mb-2">{feature.description}</p>
                      <div className="flex gap-3 text-xs">
                        <span className="text-cyan-400">+{formatPrice(feature.priceImpact)}</span>
                        <span className="text-gray-500">•</span>
                        <span className="text-gray-400">+{feature.weeksImpact}s</span>
                      </div>
                    </div>
                    {selectedFeatures.includes(feature.id) && (
                      <CheckCircle className="w-5 h-5 text-cyan-400 flex-shrink-0 ml-2" />
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            {designLevels.map((level) => (
              <button
                key={level.id}
                onClick={() => setDesignLevel(level.id)}
                className={`w-full text-left p-6 rounded-xl border-2 transition-all hover:scale-[1.02] ${
                  designLevel === level.id
                    ? 'border-cyan-500 bg-cyan-500/10'
                    : 'border-white/20 bg-white/5 hover:border-white/40'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h4 className="text-xl font-bold text-white">{level.name}</h4>
                      {level.id === 'premium' && (
                        <Sparkles className="w-5 h-5 text-yellow-400" />
                      )}
                    </div>
                    <p className="text-gray-400 mb-3">{level.description}</p>
                    <div className="text-sm text-cyan-400">
                      Multiplicador: {level.priceMultiplier}x
                      {level.weeksImpact > 0 && ` • +${level.weeksImpact} semanas`}
                    </div>
                  </div>
                  {designLevel === level.id && (
                    <CheckCircle className="w-6 h-6 text-cyan-400 flex-shrink-0 ml-4" />
                  )}
                </div>
              </button>
            ))}
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            {timelines.map((time) => (
              <button
                key={time.id}
                onClick={() => setTimeline(time.id)}
                className={`w-full text-left p-6 rounded-xl border-2 transition-all hover:scale-[1.02] ${
                  timeline === time.id
                    ? 'border-cyan-500 bg-cyan-500/10'
                    : 'border-white/20 bg-white/5 hover:border-white/40'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h4 className="text-xl font-bold text-white mb-2">{time.name}</h4>
                    <p className="text-gray-400 mb-3">{time.description}</p>
                    <div className="text-sm text-cyan-400">
                      {time.priceMultiplier > 1 && `+${((time.priceMultiplier - 1) * 100).toFixed(0)}% precio`}
                      {time.priceMultiplier < 1 && `-${((1 - time.priceMultiplier) * 100).toFixed(0)}% precio`}
                      {time.priceMultiplier === 1 && 'Precio estándar'}
                    </div>
                  </div>
                  {timeline === time.id && (
                    <CheckCircle className="w-6 h-6 text-cyan-400 flex-shrink-0 ml-4" />
                  )}
                </div>
              </button>
            ))}
          </div>
        )}

        {step === 5 && quoteResult && (
          <div>
            <div className="bg-gradient-to-r from-cyan-500/20 to-blue-500/20 border border-cyan-500/50 rounded-xl p-8 mb-8">
              <div className="flex items-center gap-3 mb-4">
                <Calculator className="w-8 h-8 text-cyan-400" />
                <h4 className="text-2xl font-bold text-white">Tu Estimación</h4>
              </div>
              <div className="text-5xl font-bold text-white mb-2">
                {formatPrice(quoteResult.priceMin)} - {formatPrice(quoteResult.priceMax)}
              </div>
              <div className="text-xl text-gray-300">
                Tiempo estimado: {quoteResult.weeks} semanas
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-200 mb-2">
                    Nombre completo *
                  </label>
                  <input
                    type="text"
                    required
                    value={contactInfo.name}
                    onChange={(e) => setContactInfo({ ...contactInfo, name: e.target.value })}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-all"
                    placeholder="Tu nombre"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-200 mb-2">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={contactInfo.email}
                    onChange={(e) => setContactInfo({ ...contactInfo, email: e.target.value })}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-all"
                    placeholder="tu@email.com"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-200 mb-2">
                    Empresa
                  </label>
                  <input
                    type="text"
                    value={contactInfo.company}
                    onChange={(e) => setContactInfo({ ...contactInfo, company: e.target.value })}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-all"
                    placeholder="Tu empresa"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-200 mb-2">
                    Teléfono
                  </label>
                  <input
                    type="tel"
                    value={contactInfo.phone}
                    onChange={(e) => setContactInfo({ ...contactInfo, phone: e.target.value })}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-all"
                    placeholder="+52 123 456 7890"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-200 mb-2">
                  Notas adicionales
                </label>
                <textarea
                  value={contactInfo.notes}
                  onChange={(e) => setContactInfo({ ...contactInfo, notes: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-all resize-none"
                  placeholder="Detalles adicionales sobre tu proyecto..."
                />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex justify-between mt-8">
        <button
          onClick={handleBack}
          disabled={step === 1}
          className="px-6 py-3 bg-white/10 border border-white/20 text-white rounded-lg font-semibold hover:bg-white/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          <ArrowLeft className="w-5 h-5" />
          Anterior
        </button>

        {step < 5 ? (
          <button
            onClick={handleNext}
            disabled={!canProceed()}
            className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-500 text-white rounded-lg font-semibold hover:from-cyan-600 hover:to-blue-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            Siguiente
            <ArrowRight className="w-5 h-5" />
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            disabled={!canProceed() || isSubmitting}
            className="px-8 py-3 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-lg font-semibold hover:from-green-600 hover:to-emerald-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isSubmitting ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Enviando...
              </>
            ) : (
              <>
                <CheckCircle className="w-5 h-5" />
                Enviar Cotización
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
