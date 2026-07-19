import { useState, useEffect } from 'react';
import {
  Zap,
  Target,
  Code2,
  Menu,
  X,
  Database,
  Cloud,
  Smartphone,
  Globe,
  Headphones,
  ExternalLink,
  User,
  Lock,
  Eye,
  EyeOff
} from 'lucide-react';
import Logo from '../components/Logo';
import ContactForm from '../components/ContactForm';
import QuoteCalculator from '../components/QuoteCalculator';
import BannerCarousel from '../components/BannerCarousel';
import ApplicationInterestModal from '../components/ApplicationInterestModal';
import { neonDb } from '../lib/neonDatabase';
import { usePageSections } from '../hooks/usePageSections';
import { useSiteAnalytics } from '../hooks/useSiteAnalytics';

interface Application {
  id: string;
  title: string;
  description: string;
  demo_url: string;
  demo_username: string | null;
  demo_password: string | null;
  image_url: string | null;
  gradient: string;
  is_active: boolean;
  display_order: number;
}

interface FeatureItem {
  number: string;
  label: string;
}

const TRACKED_SECTION_IDS = ['cotizador', 'servicios', 'aplicativos', 'nosotros', 'contacto'];

export default function HomePage() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [applications, setApplications] = useState<Application[]>([]);
  const [expandedDescriptions, setExpandedDescriptions] = useState<Record<string, boolean>>({});
  const [visibleCredentials, setVisibleCredentials] = useState<Record<string, boolean>>({});
  const [selectedApplication, setSelectedApplication] = useState<Application | null>(null);
  const { sections, loading: sectionsLoading } = usePageSections();

  const heroSection = sections.hero;
  const featuresSection = sections.features;
  const quoteSection = sections.quote;
  const servicesSection = sections.services;
  const applicationsSection = sections.applications;
  const aboutSection = sections.about;

  const contactSection = sections.contact;
  const contactInfoSource = (contactSection?.content?.info as Array<{ label: string; value: string; link?: string; icon?: string }> | undefined) || [
    { label: 'Email', value: 'info@ayalait.com.uy', link: 'mailto:info@ayalait.com.uy' },
    { label: 'Teléfono', value: '+598 92 519 111', link: 'tel:+59892519111' },
    { label: 'Ubicación', value: 'Montevideo - Uruguay' },
  ];
  const contactInfo = contactInfoSource.map((item) => {
    if (item.label === 'Email' && item.value === 'contacto@ayalait.com') {
      return { ...item, value: 'info@ayalait.com.uy', link: 'mailto:info@ayalait.com.uy' };
    }

    if (item.label === 'Teléfono' && item.value === '+1 (555) 123-4567') {
      return { ...item, value: '+598 92 519 111', link: 'tel:+59892519111' };
    }

    if (item.label === 'Ubicación' && item.value === 'Ciudad de México') {
      return { ...item, value: 'Montevideo - Uruguay' };
    }

    return item;
  });

  const footerSection = sections.footer;
  const footerYear = Number(footerSection?.content?.year) || new Date().getFullYear();

  const showHero = sectionsLoading || Boolean(heroSection);
  const showFeatures = sectionsLoading || Boolean(featuresSection);
  const showQuote = sectionsLoading || Boolean(quoteSection);
  const showServices = sectionsLoading || Boolean(servicesSection);
  const showApplications = sectionsLoading || Boolean(applicationsSection);
  const showAbout = sectionsLoading || Boolean(aboutSection);
  const showContact = sectionsLoading || Boolean(contactSection);

  useSiteAnalytics({
    pageKey: 'home',
    sectionIds: TRACKED_SECTION_IDS,
  });

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    void loadApplications();
  }, []);

  const loadApplications = async () => {
    try {
      const { data, error } = await neonDb.select<Application>('applications', {
        filters: [{ column: 'is_active', op: 'eq', value: true }],
        order: { column: 'display_order', ascending: true },
      });

      if (error) throw error;
      if (data) setApplications(data);
    } catch (error) {
      console.error('Error loading applications:', error);
    }
  };

  const services = [
    {
      icon: Code2,
      title: 'Productos digitales',
      description: 'Aplicaciones web y móviles, SaaS y plataformas internas pensadas para resolver procesos reales de negocio.'
    },
    {
      icon: Target,
      title: 'Integraciones empresariales',
      description: 'Conectamos ERP, CRM, APIs y sistemas legacy para reducir tareas manuales y mejorar el flujo de información.'
    },
    {
      icon: Cloud,
      title: 'Cloud y Azure',
      description: 'Diseñamos arquitecturas en la nube, despliegues y operación sobre Azure con foco en escalabilidad y seguridad.'
    },
    {
      icon: Zap,
      title: 'IA y automatización',
      description: 'Automatizamos procesos y creamos asistentes o flujos inteligentes que ahorran tiempo y reducen errores.'
    },
    {
      icon: Database,
      title: 'DevOps y modernización',
      description: 'CI/CD, contenedores, observabilidad y modernización de aplicaciones para equipos que necesitan solidez operativa.'
    },
    {
      icon: Headphones,
      title: 'Consultoría tecnológica',
      description: 'Acompañamiento técnico para definir arquitectura, priorizar iniciativas y llevar productos al siguiente nivel.'
    }
  ];

  const featureItemsSource = (featuresSection?.content?.items as FeatureItem[] | undefined) || [
    { number: 'Software', label: 'a medida' },
    { number: 'Integraciones', label: 'empresariales' },
    { number: 'Cloud', label: 'y Azure' },
    { number: 'IA', label: 'y automatización' },
  ];

  const featureItems = featureItemsSource.map((item) => {
    if (item.number === '500+' || item.number === '98%' || item.number === '24/7' || item.number === '15+') {
      const replacements: Record<string, FeatureItem> = {
        '500+': { number: 'Software', label: 'a medida' },
        '98%': { number: 'Integraciones', label: 'empresariales' },
        '24/7': { number: 'Cloud', label: 'y Azure' },
        '15+': { number: 'IA', label: 'y automatización' },
      };

      return replacements[item.number];
    }

    return item;
  });

  const aboutItems = aboutSection?.content?.items || [
    {
      title: 'Metodología enfocada en producto',
      description: 'Trabajamos por entregas para validar valor temprano y reducir riesgos.',
    },
    {
      title: 'Arquitectura y mantenimiento',
      description: 'Priorizamos soluciones que se puedan operar, escalar y mantener sin fricción.',
    },
    {
      title: 'Acompañamiento cercano',
      description: 'Alineamos alcance, prioridades y comunicación para avanzar con claridad.',
    },
  ];

  const DESCRIPTION_LIMIT = 180;

  const toggleDescription = (appId: string) => {
    setExpandedDescriptions((prev) => ({
      ...prev,
      [appId]: !prev[appId],
    }));
  };

  return (
    <div className="min-h-screen bg-white">
      <BannerCarousel />
      <nav className={`fixed w-full z-50 transition-all duration-300 ${
        isScrolled ? 'bg-white shadow-md' : 'bg-transparent'
      }`}>
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center">
              <Logo
                className="h-12 w-auto"
                variant={isScrolled ? 'dark' : 'light'}
              />
            </div>

            <div className="hidden md:flex items-center gap-8">
              <a href="#cotizador" className={`transition-colors hover:text-cyan-500 ${
                isScrolled ? 'text-gray-700' : 'text-white'
              }`} data-analytics-action="nav_click" data-analytics-module="nav" data-analytics-label="Cotizar">
                Cotizador
              </a>
              <a href="#servicios" className={`transition-colors hover:text-cyan-500 ${
                isScrolled ? 'text-gray-700' : 'text-white'
              }`} data-analytics-action="nav_click" data-analytics-module="nav" data-analytics-label="Servicios">
                Servicios
              </a>
              <a href="#aplicativos" className={`transition-colors hover:text-cyan-500 ${
                isScrolled ? 'text-gray-700' : 'text-white'
              }`} data-analytics-action="nav_click" data-analytics-module="nav" data-analytics-label="Soluciones">
                Soluciones
              </a>
              <a href="#nosotros" className={`transition-colors hover:text-cyan-500 ${
                isScrolled ? 'text-gray-700' : 'text-white'
              }`} data-analytics-action="nav_click" data-analytics-module="nav" data-analytics-label="Nosotros">
                Nosotros
              </a>
              <a href="#contacto" className="bg-gradient-to-r from-cyan-500 to-blue-500 text-white px-6 py-2.5 rounded-full hover:from-cyan-600 hover:to-blue-600 transition-all hover:scale-105 shadow-lg" data-analytics-action="cta_click" data-analytics-module="nav" data-analytics-label="Contacto">
                Contacto
              </a>
            </div>

            <button
              className="md:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? (
                <X className={isScrolled ? 'text-gray-900' : 'text-white'} />
              ) : (
                <Menu className={isScrolled ? 'text-gray-900' : 'text-white'} />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t">
            <div className="px-6 py-4 space-y-3">
              <a href="#cotizador" className="block text-gray-700 hover:text-cyan-600 transition-colors">
                Cotizador
              </a>
              <a href="#servicios" className="block text-gray-700 hover:text-cyan-600 transition-colors">
                Servicios
              </a>
              <a href="#aplicativos" className="block text-gray-700 hover:text-cyan-600 transition-colors">
                Soluciones
              </a>
              <a href="#nosotros" className="block text-gray-700 hover:text-cyan-600 transition-colors">
                Nosotros
              </a>
              <a href="#contacto" className="block bg-gradient-to-r from-cyan-500 to-blue-500 text-white px-6 py-2.5 rounded-full hover:from-cyan-600 hover:to-blue-600 transition-all text-center">
                Contacto
              </a>
            </div>
          </div>
        )}
      </nav>

      <section className={`relative min-h-screen flex items-center justify-center overflow-hidden bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 ${showHero ? '' : 'hidden'}`}>
        <div className="absolute inset-0 opacity-30">
          <div className="absolute top-20 left-10 w-96 h-96 bg-cyan-500 rounded-full mix-blend-multiply filter blur-3xl animate-pulse"></div>
          <div className="absolute bottom-20 right-10 w-96 h-96 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl animate-pulse delay-700"></div>
        </div>

        <div className="relative max-w-7xl mx-auto px-6 lg:px-8 py-32 text-center">
          <div className="inline-flex items-center gap-2 bg-white/5 backdrop-blur-sm px-5 py-2.5 rounded-full mb-8 border border-white/10">
            <Zap className="w-4 h-4 text-cyan-400" />
            <span className="text-gray-200 text-sm font-medium">{heroSection?.content?.badge || 'Software, integraciones y automatización'}</span>
          </div>

          <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
            {heroSection?.title || 'Software inteligente para conectar, automatizar y hacer crecer tu empresa'}
          </h1>

          <p className="text-xl md:text-2xl text-gray-300 mb-12 max-w-3xl mx-auto leading-relaxed">
            {heroSection?.subtitle || 'Diseñamos aplicaciones, integraciones, soluciones cloud y automatizaciones con inteligencia artificial para convertir procesos complejos en operaciones más simples, seguras y eficientes.'}
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="#cotizador"
              className="bg-gradient-to-r from-cyan-500 to-blue-500 text-white px-8 py-4 rounded-lg font-semibold hover:from-cyan-600 hover:to-blue-600 transition-all hover:scale-105 shadow-xl"
              data-analytics-action="cta_click"
              data-analytics-module="hero"
              data-analytics-label="Agenda una consulta"
            >
              {heroSection?.content?.cta_primary || 'Agenda una consulta'}
            </a>
            <a
              href="#servicios"
              className="bg-white/10 backdrop-blur-sm border border-white/20 text-white px-8 py-4 rounded-lg font-semibold hover:bg-white/20 transition-all"
              data-analytics-action="cta_click"
              data-analytics-module="hero"
              data-analytics-label="Conoce nuestras soluciones"
            >
              {heroSection?.content?.cta_secondary || 'Conoce nuestras soluciones'}
            </a>
          </div>

          <div className={`grid grid-cols-2 md:grid-cols-4 gap-6 mt-20 max-w-5xl mx-auto ${showFeatures ? '' : 'hidden'}`}>
            {featureItems.map((feature: { number: string; label: string }, index: number) => (
              <div
                key={index}
                className="bg-white/5 backdrop-blur-sm p-6 rounded-xl border border-white/10 hover:bg-white/10 transition-all"
              >
                <div className="text-3xl font-bold text-white mb-2">{feature.number}</div>
                <div className="text-gray-300 text-sm">{feature.label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 animate-bounce">
          <div className="w-6 h-10 border-2 border-white/20 rounded-full flex justify-center">
            <div className="w-1.5 h-3 bg-white/60 rounded-full mt-2"></div>
          </div>
        </div>
      </section>

      <section id="servicios" className={`py-24 bg-white ${showServices ? '' : 'hidden'}`}>
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="text-blue-600 font-semibold text-sm uppercase tracking-wider">{servicesSection?.content?.badge || 'Nuestros Servicios'}</span>
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mt-3 mb-4">
              {servicesSection?.title || 'Soluciones para software, integraciones e IA'}
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              {servicesSection?.subtitle || 'Construimos productos digitales, conectamos sistemas y automatizamos procesos con foco en resultados reales para tu negocio.'}
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {services.map((service, index) => (
              <div
                key={index}
                className="bg-white p-8 rounded-xl shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1 border border-gray-200 group"
              >
                <div className="w-14 h-14 bg-gradient-to-br from-cyan-500 to-blue-500 rounded-lg flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                  <service.icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">{service.title}</h3>
                <p className="text-gray-600 leading-relaxed">{service.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="aplicativos" className={`py-24 bg-gray-50 ${showApplications ? '' : 'hidden'}`}>
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="text-blue-600 font-semibold text-sm uppercase tracking-wider">{applicationsSection?.content?.badge || 'Nuestro portafolio'}</span>
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mt-3 mb-4">
              {applicationsSection?.title || 'Nuestro portafolio de soluciones'}
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              {applicationsSection?.subtitle || 'Explora las demos de los productos que hemos desarrollado y descubre cómo pueden adaptarse a tu negocio.'}
            </p>
          </div>

          <div className="flex flex-wrap justify-center items-stretch gap-8">
            {applications.length === 0 ? (
              <div className="w-full text-center py-12 text-gray-500">
                <Globe className="w-16 h-16 mx-auto mb-4 opacity-30" />
                <p>Próximamente disponibles nuestras aplicaciones demo</p>
              </div>
            ) : (
              applications.map((app) => {
                const isExpanded = Boolean(expandedDescriptions[app.id]);
                const shouldTruncate = app.description.length > DESCRIPTION_LIMIT;
                const credentialsVisible = Boolean(visibleCredentials[app.id]);

                return (
                  <div
                    key={app.id}
                    className="w-full md:max-w-[420px] lg:w-[calc((100%-4rem)/3)] lg:max-w-none bg-white rounded-xl shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1 border border-gray-200 overflow-hidden group flex flex-col"
                  >
                    <div className={'h-40 bg-gradient-to-br ' + app.gradient + ' relative overflow-hidden'}>
                      {app.image_url ? (
                        <img
                          src={app.image_url}
                          alt={app.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <>
                          <div className="absolute inset-0 bg-black/5"></div>
                          <div className="absolute inset-0 flex items-center justify-center">
                            <Globe className="w-16 h-16 text-white opacity-90" />
                          </div>
                        </>
                      )}

                      <div className="absolute -bottom-7 left-6 w-14 h-14 rounded-2xl bg-white border border-gray-200 shadow-lg flex items-center justify-center">
                        <Smartphone className="w-7 h-7 text-blue-600" />
                      </div>
                    </div>

                    <div className="p-6 pt-10 flex-1 flex flex-col">
                      <h3 className="text-xl font-bold text-gray-900 mb-2">{app.title}</h3>
                      <p
                        className={`text-gray-600 leading-relaxed ${isExpanded ? '' : 'min-h-[7.5rem]'}`}
                        style={
                          isExpanded
                            ? undefined
                            : {
                                display: '-webkit-box',
                                WebkitLineClamp: 5,
                                WebkitBoxOrient: 'vertical',
                                overflow: 'hidden',
                              }
                        }
                      >
                        {app.description}
                      </p>

                      {shouldTruncate && (
                        <button
                          type="button"
                          onClick={() => toggleDescription(app.id)}
                          className="mt-1 text-sm text-blue-600 hover:text-blue-700 font-medium transition-colors"
                        >
                          {isExpanded ? 'Leer menos' : 'Leer más'}
                        </button>
                      )}

                      {(app.demo_username || app.demo_password) && (
                        <div className="mt-4 mb-4">
                          <button
                            type="button"
                            onClick={() =>
                              setVisibleCredentials((prev) => ({
                                ...prev,
                                [app.id]: !prev[app.id],
                              }))
                            }
                            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 text-white font-medium hover:bg-slate-800 transition-all"
                            data-analytics-action="toggle_credentials"
                            data-analytics-module="aplicativos"
                            data-analytics-label={app.title}
                          >
                            {credentialsVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            {credentialsVisible ? 'Ocultar datos de prueba' : 'Ver datos de prueba'}
                          </button>

                          {credentialsVisible && (
                            <div className="mt-3 bg-gray-50 rounded-lg p-3 text-sm border border-gray-200 space-y-2">
                              {app.demo_username && (
                                <div className="flex items-center gap-2 text-gray-700">
                                  <User className="w-3.5 h-3.5" />
                                  <span className="text-xs uppercase tracking-wide text-gray-500">Usuario:</span>
                                  <span className="font-mono text-xs">{app.demo_username}</span>
                                </div>
                              )}
                              {app.demo_password && (
                                <div className="flex items-center gap-2 text-gray-700">
                                  <Lock className="w-3.5 h-3.5" />
                                  <span className="text-xs uppercase tracking-wide text-gray-500">Clave:</span>
                                  <span className="font-mono text-xs">{app.demo_password}</span>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-auto pt-2">
                        <a
                          href={app.demo_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-500 text-white rounded-lg font-semibold hover:from-cyan-600 hover:to-blue-600 transition-all"
                          data-analytics-action="demo_click"
                          data-analytics-module="aplicativos"
                          data-analytics-label={app.title}
                        >
                          Demo
                          <ExternalLink className="w-4 h-4" />
                        </a>

                        <button
                          type="button"
                          onClick={() => setSelectedApplication(app)}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-500 text-white rounded-lg font-semibold hover:from-cyan-600 hover:to-blue-600 transition-all"
                          data-analytics-action="interest_click"
                          data-analytics-module="aplicativos"
                          data-analytics-label={app.title}
                        >
                          Solicitar información
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      <ApplicationInterestModal
        isOpen={Boolean(selectedApplication)}
        appTitle={selectedApplication?.title || ''}
        onClose={() => setSelectedApplication(null)}
      />

      <section id="nosotros" className={`py-24 bg-white ${showAbout ? '' : 'hidden'}`}>
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <span className="text-blue-600 font-semibold text-sm uppercase tracking-wider">{aboutSection?.content?.badge || '¿Por qué elegirnos?'}</span>
              <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mt-3 mb-6">
                {aboutSection?.title || 'Experiencia práctica que transforma resultados'}
              </h2>
              <p className="text-lg text-gray-600 mb-8 leading-relaxed">
                {aboutSection?.subtitle || 'Combinamos desarrollo, integraciones y automatización para construir soluciones útiles, mantenibles y alineadas con la operación real de tu negocio.'}
              </p>

              <div className="space-y-4">
                {aboutItems.map((item: { title: string; description: string }, index: number) => {
                  const isBlue = index % 2 === 1;
                  return (
                    <div key={index} className="flex items-start gap-4">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-1 ${isBlue ? 'bg-blue-100' : 'bg-cyan-100'}`}>
                        <div className={`w-3 h-3 rounded-full ${isBlue ? 'bg-blue-600' : 'bg-cyan-600'}`}></div>
                      </div>
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-1">{item.title}</h4>
                        <p className="text-gray-600">{item.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="relative">
              <div className="aspect-square bg-gradient-to-br from-cyan-500 via-blue-500 to-blue-600 rounded-2xl relative overflow-hidden shadow-2xl">
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center text-white p-8">
                    <Code2 className="w-24 h-24 mx-auto mb-6 opacity-90" />
                    <p className="text-2xl font-bold">Innovación</p>
                    <p className="text-xl opacity-90">+</p>
                    <p className="text-2xl font-bold">Resultados</p>
                  </div>
                </div>
                <div className="absolute top-10 right-10 w-32 h-32 bg-white/10 rounded-full animate-pulse"></div>
                <div className="absolute bottom-10 left-10 w-24 h-24 bg-white/10 rounded-full animate-pulse delay-500"></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="cotizador" className={`py-24 bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 ${showQuote ? '' : 'hidden'}`}>
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="text-cyan-400 font-semibold text-sm uppercase tracking-wider">{quoteSection?.content?.badge || 'Estimación orientativa'}</span>
            <h2 className="text-4xl md:text-5xl font-bold text-white mt-3 mb-4">
              {quoteSection?.title || 'Calcula la inversión estimada'}
            </h2>
            <p className="text-xl text-gray-300 max-w-2xl mx-auto">
              {quoteSection?.subtitle || 'Obtén una referencia rápida y transparente del costo de tu aplicación'}
            </p>
          </div>

          <QuoteCalculator />
        </div>
      </section>

      <section id="contacto" className={`py-24 bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 text-white ${showContact ? '' : 'hidden'}`}>
        <div className="max-w-6xl mx-auto px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-6">
              {contactSection?.title || 'Hablemos de tu proyecto'}
            </h2>
            <p className="text-xl text-gray-300 mb-8">
              {contactSection?.subtitle || 'Cuéntanos qué necesitas y te ayudamos a definir el siguiente paso.'}
            </p>
          </div>

          <ContactForm />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-20 pt-16 border-t border-white/10">
            {contactInfo.slice(0, 3).map((item: { label: string; value: string }, index: number) => (
              <div key={index} className="text-center">
                <h4 className="font-semibold mb-2 text-gray-200">{item.label}</h4>
                <p className="text-gray-400">{item.value}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="bg-slate-950 text-gray-400 py-12 border-t border-gray-800">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center opacity-90 hover:opacity-100 transition-opacity">
              <Logo className="h-12 w-auto" variant="light" />
            </div>
            <p className="text-sm text-gray-500">© {footerYear} Ayala IT. Todos los derechos reservados.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
