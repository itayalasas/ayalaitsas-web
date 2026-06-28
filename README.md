ayala-it-sas

Usa `.env.example` como base para crear tu `.env` local.

## Variables de entorno

- `VITE_TURNSTILE_SITE_KEY`: Site key de Cloudflare Turnstile para habilitar captcha en formularios públicos.
- `VITE_NEON_API_URL`: URL de la gateway que expone Neon/PostgreSQL.
- `VITE_NEON_API_KEY`: API key que consume el frontend para hablar con la gateway.
- `VITE_API_GATEWAY_URL`: Gateway externa opcional para sincronizar mensajes y cotizaciones con el CRM.
- `VITE_API_GATEWAY_KEY`: API key opcional de la gateway externa del CRM.
- `VITE_AUTHSYSTEM_BASE_URL`: Base URL de AuthSystem para login/registro, por ejemplo `https://celadon-begonia-d7eb0e.netlify.app`.
- `VITE_AUTHSYSTEM_EXCHANGE_CODE_URL`: URL completa del endpoint para intercambiar el `code`, por ejemplo `https://sfqtmnncgiqkveaoqckt.supabase.co/functions/v1/auth-exchange-code`.
- `VITE_AUTHSYSTEM_APPLICATION_ID`: Identificador de la aplicación en AuthSystem.
- `VITE_AUTHSYSTEM_API_KEY`: API key de AuthSystem para construir las URLs de login/registro y llamar al intercambio del `code`.
- `VITE_AUTHSYSTEM_REDIRECT_URI`: Callback de regreso en tu app, por ejemplo `https://tuapp.com/callback`.
- `VITE_ANALYTICS_SESSION_START_URL`: Endpoint externo para iniciar la sesión de analytics, por ejemplo `https://.../analytics-session-start`.

## Variables del backend de la gateway Neon

- `DATABASE_URL`: connection string de Neon/PostgreSQL 18.
- `API_KEY`: llave que valida la gateway.

## Analytics server-side (IP / país)

- Fuente del gateway: `api/neon-gateway/index.ts`
- Endpoint activo: `VITE_NEON_API_URL`
- Despliegue actual: Azure Container Apps
- Requiere tener aplicadas las migraciones de analítica para guardar IP/país en `site_analytics_sessions`.
- El inicio de sesión de analytics ahora llama al endpoint externo `VITE_ANALYTICS_SESSION_START_URL`.
