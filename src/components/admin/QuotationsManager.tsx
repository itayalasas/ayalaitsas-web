import { useState, useEffect } from 'react';
import { FileText, Mail, Phone, Calendar, DollarSign, Clock, Eye, Trash2 } from 'lucide-react';
import { neonDb } from '../../lib/neonDatabase';

interface Quotation {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  project_type: string;
  features: string[];
  design_level: string;
  timeline: string;
  price_min: number;
  price_max: number;
  estimated_weeks: number;
  notes: string | null;
  status: string;
  created_at: string;
}

export default function QuotationsManager() {
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedQuotation, setSelectedQuotation] = useState<Quotation | null>(null);

  useEffect(() => {
    void loadQuotations();
  }, []);

  const loadQuotations = async () => {
    try {
      const { data, error } = await neonDb.select<Quotation>('quotations', {
        order: { column: 'created_at', ascending: false },
      });

      if (error) throw error;
      setQuotations(data || []);
    } catch (error) {
      console.error('Error loading quotations:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (id: string, status: string) => {
    try {
      const { error } = await neonDb.update(
        'quotations',
        [{ column: 'id', op: 'eq', value: id }],
        { status }
      );

      if (error) throw error;
      void loadQuotations();
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  const deleteQuotation = async (id: string) => {
    if (!confirm('¿Estás seguro de eliminar esta cotización?')) return;

    try {
      const { error } = await neonDb.delete('quotations', [{ column: 'id', op: 'eq', value: id }]);

      if (error) throw error;
      void loadQuotations();
      if (selectedQuotation?.id === id) setSelectedQuotation(null);
    } catch (error) {
      console.error('Error deleting quotation:', error);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-UY', {
      style: 'currency',
      currency: 'UYU',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="text-white">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">Cotizaciones</h2>
        <div className="text-sm text-gray-300">
          Total: {quotations.length} cotizaciones
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="space-y-4 max-h-[calc(100vh-300px)] overflow-y-auto pr-2">
          {quotations.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No hay cotizaciones todavía</p>
            </div>
          ) : (
            quotations.map((quotation) => (
              <div
                key={quotation.id}
                className={`bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg p-4 cursor-pointer transition-all ${
                  selectedQuotation?.id === quotation.id ? 'ring-2 ring-cyan-500' : ''
                }`}
                onClick={() => setSelectedQuotation(quotation)}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg">{quotation.name}</h3>
                    <div className="flex items-center gap-2 text-sm text-gray-300 mt-1">
                      <Mail className="w-4 h-4" />
                      {quotation.email}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${
                      quotation.status === 'new'
                        ? 'bg-cyan-500/20 text-cyan-400'
                        : quotation.status === 'reviewed'
                        ? 'bg-blue-500/20 text-blue-400'
                        : 'bg-green-500/20 text-green-400'
                    }`}
                  >
                    {quotation.status === 'new' ? 'Nuevo' : quotation.status === 'reviewed' ? 'Revisado' : 'Enviado'}
                  </span>
                </div>

                <div className="space-y-1 mb-2">
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <FileText className="w-4 h-4" />
                    {quotation.project_type}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <DollarSign className="w-4 h-4" />
                    {formatCurrency(quotation.price_min)} - {formatCurrency(quotation.price_max)}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <Clock className="w-4 h-4" />
                    {quotation.estimated_weeks} semanas
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <Calendar className="w-3 h-3" />
                  {new Date(quotation.created_at).toLocaleString('es-ES')}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="bg-white/5 border border-white/10 rounded-lg p-6 sticky top-6 max-h-[calc(100vh-300px)] overflow-y-auto">
          {selectedQuotation ? (
            <div>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold">Detalles de Cotización</h3>
                <div className="flex gap-2">
                  {selectedQuotation.status === 'new' && (
                    <button
                      onClick={() => updateStatus(selectedQuotation.id, 'reviewed')}
                      className="p-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 rounded-lg transition-all"
                      title="Marcar como revisado"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={() => deleteQuotation(selectedQuotation.id)}
                    className="p-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg transition-all"
                    title="Eliminar"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-gray-400 mb-1 block">Nombre</label>
                    <p className="text-white font-medium">{selectedQuotation.name}</p>
                  </div>

                  <div>
                    <label className="text-sm text-gray-400 mb-1 block">Email</label>
                    <a
                      href={`mailto:${selectedQuotation.email}`}
                      className="text-cyan-400 hover:text-cyan-300 transition-colors"
                    >
                      {selectedQuotation.email}
                    </a>
                  </div>

                  {selectedQuotation.phone && (
                    <div>
                      <label className="text-sm text-gray-400 mb-1 block">Teléfono</label>
                      <a
                        href={`tel:${selectedQuotation.phone}`}
                        className="text-cyan-400 hover:text-cyan-300 transition-colors flex items-center gap-2"
                      >
                        <Phone className="w-4 h-4" />
                        {selectedQuotation.phone}
                      </a>
                    </div>
                  )}

                  {selectedQuotation.company && (
                    <div>
                      <label className="text-sm text-gray-400 mb-1 block">Empresa</label>
                      <p className="text-white">{selectedQuotation.company}</p>
                    </div>
                  )}
                </div>

                <div className="border-t border-white/10 pt-4">
                  <h4 className="font-semibold mb-3">Detalles del Proyecto</h4>

                  <div className="space-y-3">
                    <div>
                      <label className="text-sm text-gray-400 mb-1 block">Tipo de Proyecto</label>
                      <p className="text-white">{selectedQuotation.project_type}</p>
                    </div>

                    <div>
                      <label className="text-sm text-gray-400 mb-1 block">Características</label>
                      <div className="flex flex-wrap gap-2 mt-1">
                        {selectedQuotation.features.map((feature, index) => (
                          <span
                            key={index}
                            className="px-2 py-1 bg-cyan-500/20 text-cyan-400 rounded text-sm"
                          >
                            {feature}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-3">
                      <div>
                        <label className="text-sm text-gray-400 mb-1 block">Nivel de Diseño</label>
                        <p className="text-white">{selectedQuotation.design_level}</p>
                      </div>

                      <div>
                        <label className="text-sm text-gray-400 mb-1 block">Timeline</label>
                        <p className="text-white">{selectedQuotation.timeline}</p>
                      </div>
                    </div>

                    <div>
                      <label className="text-sm text-gray-400 mb-1 block">Rango de Precio</label>
                      <p className="text-white text-lg font-semibold">
                        {formatCurrency(selectedQuotation.price_min)} - {formatCurrency(selectedQuotation.price_max)}
                      </p>
                    </div>

                    <div>
                      <label className="text-sm text-gray-400 mb-1 block">Tiempo Estimado</label>
                      <p className="text-white">{selectedQuotation.estimated_weeks} semanas</p>
                    </div>

                    {selectedQuotation.notes && (
                      <div>
                        <label className="text-sm text-gray-400 mb-1 block">Notas Adicionales</label>
                        <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                          <p className="text-white whitespace-pre-wrap">{selectedQuotation.notes}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="border-t border-white/10 pt-4">
                  <label className="text-sm text-gray-400 mb-1 block">Fecha de solicitud</label>
                  <p className="text-white">{new Date(selectedQuotation.created_at).toLocaleString('es-ES')}</p>
                </div>

                <div className="flex gap-2 pt-4">
                  <select
                    value={selectedQuotation.status}
                    onChange={(e) => updateStatus(selectedQuotation.id, e.target.value)}
                    className="flex-1 px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  >
                    <option value="new">Nuevo</option>
                    <option value="reviewed">Revisado</option>
                    <option value="sent">Enviado</option>
                  </select>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-gray-400">
              <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>Selecciona una cotización para ver los detalles</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
