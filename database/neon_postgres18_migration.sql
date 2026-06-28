-- Neon PostgreSQL 18 schema extracted from the Supabase migrations.
--
-- Removed Supabase-only pieces:
--   - Row Level Security (RLS) and policies
--   - `auth.users` foreign keys
--   - `storage.buckets` / `storage.objects`
--   - `anon` / `authenticated` role checks
--
-- Notes:
--   - `image_url` stays as a plain URL field; file storage must be handled outside PostgreSQL.
--   - `updated_by` and `user_id` remain UUID columns without a Supabase auth dependency.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  phone text,
  company text,
  message text NOT NULL,
  status text DEFAULT 'new' NOT NULL,
  api_sync_status text DEFAULT 'pending',
  api_sync_attempts integer DEFAULT 0,
  last_sync_attempt timestamptz,
  api_error_message text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS quotations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  company text,
  phone text,
  project_type text NOT NULL,
  features jsonb DEFAULT '[]'::jsonb,
  design_level text NOT NULL,
  timeline text NOT NULL,
  estimated_price_min integer NOT NULL,
  estimated_price_max integer NOT NULL,
  estimated_weeks integer NOT NULL,
  status text DEFAULT 'pending' NOT NULL,
  notes text,
  api_sync_status text DEFAULT 'pending',
  api_sync_attempts integer DEFAULT 0,
  last_sync_attempt timestamptz,
  api_error_message text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS site_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text UNIQUE NOT NULL,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  description text,
  updated_at timestamptz DEFAULT now(),
  updated_by uuid
);

CREATE TABLE IF NOT EXISTS banners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text NOT NULL,
  type text DEFAULT 'info',
  link_url text,
  link_text text,
  background_color text DEFAULT '#3b82f6',
  text_color text DEFAULT '#ffffff',
  is_active boolean DEFAULT true,
  display_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS page_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section_key text UNIQUE NOT NULL,
  title text NOT NULL,
  subtitle text,
  content jsonb DEFAULT '{}'::jsonb,
  is_visible boolean DEFAULT true,
  display_order integer DEFAULT 0,
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  demo_url text NOT NULL,
  demo_username text,
  demo_password text,
  image_url text,
  gradient text DEFAULT 'from-cyan-500 to-blue-500',
  is_active boolean DEFAULT true,
  display_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS site_analytics_sessions (
  session_id uuid PRIMARY KEY,
  visitor_id uuid NOT NULL,
  started_at timestamptz DEFAULT now() NOT NULL,
  ended_at timestamptz,
  last_activity_at timestamptz DEFAULT now(),
  connected_seconds integer DEFAULT 0 NOT NULL,
  landing_page text,
  user_agent text,
  referrer text,
  ip_address text,
  country_code text,
  country_name text,
  is_authenticated boolean DEFAULT false NOT NULL,
  user_id uuid
);

CREATE TABLE IF NOT EXISTS site_analytics_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES site_analytics_sessions(session_id) ON DELETE CASCADE,
  visitor_id uuid NOT NULL,
  event_type text NOT NULL,
  module_key text,
  path text,
  label text,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_banners_active
  ON banners(is_active, display_order);

CREATE INDEX IF NOT EXISTS idx_banners_order
  ON banners(display_order);

CREATE INDEX IF NOT EXISTS idx_page_sections_visible
  ON page_sections(is_visible, display_order);

CREATE INDEX IF NOT EXISTS idx_applications_active
  ON applications(is_active, display_order);

CREATE INDEX IF NOT EXISTS idx_contact_messages_sync
  ON contact_messages(api_sync_status);

CREATE INDEX IF NOT EXISTS idx_quotations_sync
  ON quotations(api_sync_status);

CREATE INDEX IF NOT EXISTS idx_analytics_sessions_started_at
  ON site_analytics_sessions(started_at DESC);

CREATE INDEX IF NOT EXISTS idx_analytics_sessions_visitor_id
  ON site_analytics_sessions(visitor_id);

CREATE INDEX IF NOT EXISTS idx_analytics_sessions_country_code
  ON site_analytics_sessions(country_code);

CREATE INDEX IF NOT EXISTS idx_analytics_events_created_at
  ON site_analytics_events(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_analytics_events_module_key
  ON site_analytics_events(module_key);

CREATE INDEX IF NOT EXISTS idx_analytics_events_event_type
  ON site_analytics_events(event_type);

CREATE INDEX IF NOT EXISTS idx_analytics_events_session_id
  ON site_analytics_events(session_id);

INSERT INTO page_sections (section_key, title, subtitle, content, is_visible, display_order)
VALUES
  (
    'hero',
    'Soluciones tecnológicas para tu negocio',
    'Desarrollamos software personalizado que impulsa la transformación digital de tu empresa con tecnología de vanguardia',
    $$
    {
      "badge": "Desarrollo de software a medida",
      "cta_primary": "Cotizar Proyecto",
      "cta_secondary": "Ver Servicios"
    }
    $$::jsonb,
    true,
    1
  ),
  (
    'features',
    'Nuestras Métricas',
    '',
    $$
    {
      "items": [
        { "number": "500+", "label": "Proyectos Completados" },
        { "number": "98%", "label": "Satisfacción Cliente" },
        { "number": "24/7", "label": "Soporte Técnico" },
        { "number": "15+", "label": "Años de Experiencia" }
      ]
    }
    $$::jsonb,
    true,
    2
  ),
  (
    'quote',
    'Calcula el costo de tu proyecto',
    'Obtén una estimación instantánea y transparente del costo de tu aplicación',
    $$
    {
      "badge": "Cotizador Inteligente"
    }
    $$::jsonb,
    true,
    3
  ),
  (
    'services',
    'Desarrollo de software a medida',
    'Soluciones tecnológicas personalizadas diseñadas específicamente para las necesidades de tu negocio',
    $$
    {
      "badge": "Nuestros Servicios",
      "services": [
        {
          "icon": "Code2",
          "title": "Desarrollo Web Personalizado",
          "description": "Creamos sitios web y aplicaciones web a medida que se adaptan perfectamente a las necesidades específicas de tu negocio, utilizando las últimas tecnologías."
        },
        {
          "icon": "Smartphone",
          "title": "Aplicaciones Móviles",
          "description": "Desarrollamos aplicaciones móviles nativas y multiplataforma para iOS y Android que ofrecen experiencias excepcionales a tus usuarios."
        },
        {
          "icon": "Database",
          "title": "Integración de Sistemas",
          "description": "Conectamos tus sistemas existentes para optimizar procesos, automatizar tareas y mejorar la eficiencia operativa de tu empresa."
        },
        {
          "icon": "Settings",
          "title": "Consultoría Tecnológica",
          "description": "Te asesoramos en la selección e implementación de las mejores soluciones tecnológicas para alcanzar tus objetivos empresariales."
        },
        {
          "icon": "Headphones",
          "title": "Soporte y Mantenimiento",
          "description": "Acompañamiento técnico continuo, actualizaciones y optimizaciones para mantener tu software funcionando perfectamente."
        },
        {
          "icon": "Cloud",
          "title": "Transformación Digital",
          "description": "Impulsamos la digitalización de tu negocio con estrategias y herramientas que mejoran tu competitividad en el mercado."
        }
      ]
    }
    $$::jsonb,
    true,
    4
  ),
  (
    'applications',
    'Prueba nuestras soluciones',
    'Accede a las demos de los aplicativos que hemos desarrollado y descubre cómo pueden transformar tu negocio',
    $$
    {
      "badge": "Nuestros Aplicativos"
    }
    $$::jsonb,
    true,
    5
  ),
  (
    'about',
    'Experiencia que transforma resultados',
    'Somos un equipo de expertos en desarrollo de software que combina creatividad e innovación técnica para crear soluciones digitales que realmente funcionan.',
    $$
    {
      "badge": "¿Por qué elegirnos?",
      "items": [
        {
          "title": "Metodología ágil",
          "description": "Desarrollo iterativo que se adapta a tus necesidades en tiempo real"
        },
        {
          "title": "Tecnología de punta",
          "description": "Utilizamos las últimas herramientas y frameworks del mercado"
        },
        {
          "title": "Soporte continuo",
          "description": "Acompañamiento técnico permanente para garantizar tu éxito"
        }
      ]
    }
    $$::jsonb,
    true,
    6
  ),
  (
    'contact',
    '¿Listo para transformar tu negocio?',
    'Cuéntanos sobre tu proyecto y te contactaremos pronto',
    $$
    {
      "info": [
        {
          "icon": "Mail",
          "label": "Email",
          "value": "contacto@ayalait.com",
          "link": "mailto:contacto@ayalait.com"
        },
        {
          "icon": "Phone",
          "label": "Teléfono",
          "value": "+57 (310) 123-4567",
          "link": "tel:+573101234567"
        },
        {
          "icon": "MapPin",
          "label": "Ubicación",
          "value": "Bogotá, Colombia",
          "link": null
        }
      ]
    }
    $$::jsonb,
    true,
    7
  ),
  (
    'footer',
    'Pie de firma',
    'Configuración del pie de página',
    jsonb_build_object('year', EXTRACT(YEAR FROM NOW())::int),
    true,
    8
  )
ON CONFLICT (section_key) DO UPDATE SET
  title = EXCLUDED.title,
  subtitle = EXCLUDED.subtitle,
  content = EXCLUDED.content,
  is_visible = EXCLUDED.is_visible,
  display_order = EXCLUDED.display_order,
  updated_at = NOW();
