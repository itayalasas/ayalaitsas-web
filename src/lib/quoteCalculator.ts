export interface ProjectType {
  id: string;
  name: string;
  description: string;
  basePrice: number;
  baseWeeks: number;
}

export interface Feature {
  id: string;
  name: string;
  description: string;
  priceImpact: number;
  weeksImpact: number;
  category: string;
}

export interface DesignLevel {
  id: string;
  name: string;
  description: string;
  priceMultiplier: number;
  weeksImpact: number;
}

export interface Timeline {
  id: string;
  name: string;
  description: string;
  priceMultiplier: number;
}

export const projectTypes: ProjectType[] = [
  {
    id: 'landing_page',
    name: 'Landing Page',
    description: 'Página de aterrizaje profesional con formulario de contacto',
    basePrice: 15000,
    baseWeeks: 2
  },
  {
    id: 'corporate_website',
    name: 'Sitio Web Corporativo',
    description: 'Sitio web completo con múltiples secciones y contenido',
    basePrice: 35000,
    baseWeeks: 4
  },
  {
    id: 'web_app',
    name: 'Aplicación Web',
    description: 'Sistema web con autenticación y funcionalidades personalizadas',
    basePrice: 80000,
    baseWeeks: 8
  },
  {
    id: 'ecommerce',
    name: 'E-commerce',
    description: 'Tienda online con catálogo, carrito y pasarela de pagos',
    basePrice: 100000,
    baseWeeks: 10
  },
  {
    id: 'mobile_app',
    name: 'App Móvil',
    description: 'Aplicación móvil nativa o multiplataforma',
    basePrice: 120000,
    baseWeeks: 12
  },
  {
    id: 'custom_software',
    name: 'Software a Medida',
    description: 'Solución empresarial personalizada y compleja',
    basePrice: 200000,
    baseWeeks: 16
  }
];

export const features: Feature[] = [
  {
    id: 'auth',
    name: 'Sistema de Autenticación',
    description: 'Login, registro y gestión de usuarios',
    priceImpact: 15000,
    weeksImpact: 1,
    category: 'backend'
  },
  {
    id: 'admin_panel',
    name: 'Panel de Administración',
    description: 'Dashboard para gestión de contenido y usuarios',
    priceImpact: 25000,
    weeksImpact: 2,
    category: 'backend'
  },
  {
    id: 'payment_gateway',
    name: 'Pasarela de Pagos',
    description: 'Integración con Stripe, PayPal u otros',
    priceImpact: 20000,
    weeksImpact: 2,
    category: 'integration'
  },
  {
    id: 'real_time',
    name: 'Funcionalidad en Tiempo Real',
    description: 'Chat, notificaciones o actualizaciones en vivo',
    priceImpact: 30000,
    weeksImpact: 3,
    category: 'backend'
  },
  {
    id: 'api_integration',
    name: 'Integración de APIs',
    description: 'Conexión con servicios externos (CRM, ERP, etc)',
    priceImpact: 18000,
    weeksImpact: 2,
    category: 'integration'
  },
  {
    id: 'analytics',
    name: 'Analytics y Reportes',
    description: 'Dashboards con gráficos y métricas',
    priceImpact: 22000,
    weeksImpact: 2,
    category: 'features'
  },
  {
    id: 'search',
    name: 'Búsqueda Avanzada',
    description: 'Sistema de búsqueda con filtros',
    priceImpact: 12000,
    weeksImpact: 1,
    category: 'features'
  },
  {
    id: 'notifications',
    name: 'Sistema de Notificaciones',
    description: 'Email, SMS o push notifications',
    priceImpact: 15000,
    weeksImpact: 1,
    category: 'features'
  },
  {
    id: 'multilanguage',
    name: 'Multi-idioma',
    description: 'Soporte para múltiples idiomas',
    priceImpact: 10000,
    weeksImpact: 1,
    category: 'features'
  },
  {
    id: 'file_upload',
    name: 'Carga de Archivos',
    description: 'Sistema para subir y gestionar archivos',
    priceImpact: 8000,
    weeksImpact: 1,
    category: 'features'
  }
];

export const designLevels: DesignLevel[] = [
  {
    id: 'basic',
    name: 'Diseño Básico',
    description: 'Diseño limpio y funcional con plantillas base',
    priceMultiplier: 1.0,
    weeksImpact: 0
  },
  {
    id: 'professional',
    name: 'Diseño Profesional',
    description: 'Diseño personalizado y atractivo',
    priceMultiplier: 1.3,
    weeksImpact: 1
  },
  {
    id: 'premium',
    name: 'Diseño Premium',
    description: 'Diseño de alta gama con animaciones y UX avanzado',
    priceMultiplier: 1.6,
    weeksImpact: 2
  }
];

export const timelines: Timeline[] = [
  {
    id: 'urgent',
    name: 'Urgente (Prioridad Alta)',
    description: 'Desarrollo acelerado con equipo dedicado',
    priceMultiplier: 1.4
  },
  {
    id: 'normal',
    name: 'Normal (4-6 semanas)',
    description: 'Timeline estándar de desarrollo',
    priceMultiplier: 1.0
  },
  {
    id: 'flexible',
    name: 'Flexible (Sin prisa)',
    description: 'Timeline extendido con mejor precio',
    priceMultiplier: 0.85
  }
];

export interface QuoteResult {
  priceMin: number;
  priceMax: number;
  weeks: number;
}

export function calculateQuote(
  projectTypeId: string,
  selectedFeatures: string[],
  designLevelId: string,
  timelineId: string
): QuoteResult {
  const project = projectTypes.find(p => p.id === projectTypeId);
  const design = designLevels.find(d => d.id === designLevelId);
  const timeline = timelines.find(t => t.id === timelineId);

  if (!project || !design || !timeline) {
    return { priceMin: 0, priceMax: 0, weeks: 0 };
  }

  let basePrice = project.basePrice;
  let baseWeeks = project.baseWeeks;

  selectedFeatures.forEach(featureId => {
    const feature = features.find(f => f.id === featureId);
    if (feature) {
      basePrice += feature.priceImpact;
      baseWeeks += feature.weeksImpact;
    }
  });

  basePrice = basePrice * design.priceMultiplier;
  baseWeeks += design.weeksImpact;

  const finalPrice = basePrice * timeline.priceMultiplier;

  return {
    priceMin: Math.round(finalPrice * 0.9),
    priceMax: Math.round(finalPrice * 1.1),
    weeks: Math.ceil(baseWeeks)
  };
}
