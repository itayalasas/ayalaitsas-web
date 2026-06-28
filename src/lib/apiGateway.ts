import { projectTypes, features, designLevels, timelines } from './quoteCalculator';

interface QuotationData {
  name: string;
  email: string;
  phone: string;
  company: string;
  notes: string;
  projectType: string;
  selectedFeatures: string[];
  designLevel: string;
  timeline: string;
  priceMin: number;
  priceMax: number;
  weeks: number;
}

interface ApiGatewayResponse {
  success: boolean;
  skipped?: boolean;
  reason?: string;
  conversation_id: string;
  assigned_user_id: string | null;
  extras_received: number;
}

function createSkippedResponse(reason: string): ApiGatewayResponse {
  return {
    success: false,
    skipped: true,
    reason,
    conversation_id: '',
    assigned_user_id: null,
    extras_received: 0,
  };
}

export async function sendQuotationToGateway(data: QuotationData): Promise<ApiGatewayResponse> {
  const apiUrl = import.meta.env.VITE_API_GATEWAY_URL;
  const apiKey = import.meta.env.VITE_API_GATEWAY_KEY;

  if (!apiUrl || !apiKey) {
    console.warn('API Gateway configuration is missing. Quotation sync will be skipped.');
    return createSkippedResponse('API Gateway configuration is missing');
  }

  const averageEstimate = Math.round((data.priceMin + data.priceMax) / 2);

  const projectTypeData = projectTypes.find(p => p.id === data.projectType);
  const designLevelData = designLevels.find(d => d.id === data.designLevel);
  const timelineData = timelines.find(t => t.id === data.timeline);

  const selectedFeatureNames = data.selectedFeatures.map(featureId => {
    const feature = features.find(f => f.id === featureId);
    return feature ? feature.name : featureId;
  });

  const timelineMap: Record<string, string> = {
    urgent: 'alta',
    normal: 'media',
    flexible: 'baja'
  };

  const estimatedDevelopers = Math.max(1, Math.ceil(data.weeks / 8));
  const teamSizeDescription = estimatedDevelopers === 1
    ? '1 desarrollador'
    : `${estimatedDevelopers} desarrolladores`;

  const requestBody = {
    name: data.name,
    email: data.email,
    phone: data.phone || '',
    company: data.company || '',
    message: data.notes || `Solicitud de cotización para ${projectTypeData?.name || data.projectType}`,
    page_url: window.location.href,
    source_domain: window.location.hostname,
    source_detail: 'cotizador_web',

    estimate_value: averageEstimate,
    currency: 'UYU',
    estimated_time: `${data.weeks} semanas`,
    timeline: new Date().getFullYear().toString(),
    budget: data.priceMax,
    project_type: projectTypeData?.name || data.projectType,

    services: selectedFeatureNames,
    priority: timelineMap[data.timeline] || 'media',
    team_size: teamSizeDescription,
    design_level: designLevelData?.name || data.designLevel,
    timeline_preference: timelineData?.name || data.timeline
  };

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Integration-Key': apiKey
    },
    body: JSON.stringify(requestBody)
  });

  if (!response.ok) {
    throw new Error(`API Gateway error: ${response.statusText}`);
  }

  return await response.json();
}

interface ContactData {
  name: string;
  email: string;
  phone: string;
  company: string;
  message: string;
  turnstileToken?: string;
}

export async function sendContactToGateway(data: ContactData): Promise<ApiGatewayResponse> {
  const apiUrl = import.meta.env.VITE_API_GATEWAY_URL;
  const apiKey = import.meta.env.VITE_API_GATEWAY_KEY;

  if (!apiUrl || !apiKey) {
    console.warn('API Gateway configuration is missing. Contact sync will be skipped.');
    return createSkippedResponse('API Gateway configuration is missing');
  }

  const requestBody = {
    name: data.name,
    email: data.email,
    phone: data.phone || '',
    company: data.company || '',
    message: data.message,
    page_url: window.location.href,
    source_domain: window.location.hostname,
    source_detail: 'formulario_contacto',
    turnstile_token: data.turnstileToken || null,
  };

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Integration-Key': apiKey
    },
    body: JSON.stringify(requestBody)
  });

  if (!response.ok) {
    throw new Error(`API Gateway error: ${response.statusText}`);
  }

  return await response.json();
}
