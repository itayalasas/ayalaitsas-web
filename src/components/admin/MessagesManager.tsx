import { useState, useEffect, useCallback } from 'react';
import { Mail, Building2, Phone, Calendar, RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react';
import { sendContactToGateway } from '../../lib/apiGateway';
import { neonDb } from '../../lib/neonDatabase';

interface Message {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  message: string;
  status: string;
  api_sync_status: string;
  api_sync_attempts: number;
  last_sync_attempt: string | null;
  api_error_message: string | null;
  created_at: string;
}

export default function MessagesManager() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);
  const [retrying, setRetrying] = useState<string | null>(null);

  const loadMessages = useCallback(async () => {
    try {
      const { data, error } = await neonDb.select<Message>('contact_messages', {
        order: { column: 'created_at', ascending: false },
      });

      if (error) throw error;
      setMessages(data || []);

      if (selectedMessage) {
        const updated = data?.find(m => m.id === selectedMessage.id);
        if (updated) setSelectedMessage(updated);
      }
    } catch (error) {
      console.error('Error loading messages:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedMessage]);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  const retrySync = async (message: Message) => {
    setRetrying(message.id);
    try {
      const gatewayResult = await sendContactToGateway({
        name: message.name,
        email: message.email,
        phone: message.phone || '',
        company: message.company || '',
        message: message.message
      });

      if (gatewayResult.skipped) {
        const { error } = await neonDb.update(
          'contact_messages',
          [{ column: 'id', op: 'eq', value: message.id }],
          {
            api_sync_status: 'pending',
            api_sync_attempts: message.api_sync_attempts + 1,
            last_sync_attempt: new Date().toISOString(),
            api_error_message: gatewayResult.reason || 'API Gateway configuration is missing'
          }
        );

        if (error) throw error;
        alert('El gateway CRM no está configurado. El mensaje quedó pendiente de sincronización.');
        void loadMessages();
        return;
      }

      const { error } = await neonDb.update(
        'contact_messages',
        [{ column: 'id', op: 'eq', value: message.id }],
        {
          api_sync_status: 'success',
          api_sync_attempts: message.api_sync_attempts + 1,
          last_sync_attempt: new Date().toISOString(),
          api_error_message: null
        }
      );

      if (error) throw error;
      alert('Mensaje reenviado exitosamente al CRM');
      void loadMessages();
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      const { error: updateError } = await neonDb.update(
        'contact_messages',
        [{ column: 'id', op: 'eq', value: message.id }],
        {
          api_sync_status: 'failed',
          api_sync_attempts: message.api_sync_attempts + 1,
          last_sync_attempt: new Date().toISOString(),
          api_error_message: errorMessage
        }
      );

      if (updateError) console.error('Error updating sync status:', updateError);
      alert('Error al reenviar el mensaje. Por favor intenta de nuevo.');
      void loadMessages();
    } finally {
      setRetrying(null);
    }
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
        <h2 className="text-2xl font-bold">Mensajes de Contacto</h2>
        <div className="text-sm text-gray-300">
          Total: {messages.length} mensajes
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="space-y-4 max-h-[calc(100vh-300px)] overflow-y-auto pr-2">
          {messages.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <Mail className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No hay mensajes todavía</p>
            </div>
          ) : (
            messages.map((message) => (
              <div
                key={message.id}
                className={'bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg p-4 cursor-pointer transition-all ' + (selectedMessage?.id === message.id ? 'ring-2 ring-cyan-500' : '')}
                onClick={() => setSelectedMessage(message)}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg">{message.name}</h3>
                    <div className="flex items-center gap-2 text-sm text-gray-300 mt-1">
                      <Mail className="w-4 h-4" />
                      {message.email}
                    </div>
                  </div>
                  <span
                    className={'px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap ' + (message.api_sync_status === 'success' ? 'bg-green-500/20 text-green-400' : message.api_sync_status === 'failed' ? 'bg-red-500/20 text-red-400' : 'bg-yellow-500/20 text-yellow-400')}
                  >
                    {message.api_sync_status === 'success' ? 'Sincronizado' : message.api_sync_status === 'failed' ? 'Error CRM' : 'Pendiente'}
                  </span>
                </div>

                {message.company && (
                  <div className="flex items-center gap-2 text-sm text-gray-300 mb-2">
                    <Building2 className="w-4 h-4" />
                    {message.company}
                  </div>
                )}

                <p className="text-gray-300 text-sm line-clamp-2 mb-2">{message.message}</p>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs text-gray-400">
                    <Calendar className="w-3 h-3" />
                    {new Date(message.created_at).toLocaleString('es-ES')}
                  </div>
                  {message.api_sync_status === 'failed' && (
                    <span className="text-xs text-red-400">
                      {message.api_sync_attempts} intento(s)
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="bg-white/5 border border-white/10 rounded-lg p-6 sticky top-6 max-h-[calc(100vh-200px)] overflow-y-auto">
          {selectedMessage ? (
            <div>
              <h3 className="text-xl font-bold mb-6">Detalles del Mensaje</h3>

              <div className="space-y-4">
                <div>
                  <label className="text-sm text-gray-400 mb-1 block">Nombre</label>
                  <p className="text-white font-medium">{selectedMessage.name}</p>
                </div>

                <div>
                  <label className="text-sm text-gray-400 mb-1 block">Email</label>
                  <a
                    href={'mailto:' + selectedMessage.email}
                    className="text-cyan-400 hover:text-cyan-300 transition-colors"
                  >
                    {selectedMessage.email}
                  </a>
                </div>

                {selectedMessage.phone && (
                  <div>
                    <label className="text-sm text-gray-400 mb-1 block">Teléfono</label>
                    <a
                      href={'tel:' + selectedMessage.phone}
                      className="text-cyan-400 hover:text-cyan-300 transition-colors flex items-center gap-2"
                    >
                      <Phone className="w-4 h-4" />
                      {selectedMessage.phone}
                    </a>
                  </div>
                )}

                {selectedMessage.company && (
                  <div>
                    <label className="text-sm text-gray-400 mb-1 block">Empresa</label>
                    <p className="text-white">{selectedMessage.company}</p>
                  </div>
                )}

                <div>
                  <label className="text-sm text-gray-400 mb-1 block">Mensaje</label>
                  <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                    <p className="text-white whitespace-pre-wrap">{selectedMessage.message}</p>
                  </div>
                </div>

                <div className="border-t border-white/10 pt-4">
                  <label className="text-sm text-gray-400 mb-2 block">Estado de Sincronización con CRM</label>
                  <div className="flex items-center gap-2 mb-2">
                    {selectedMessage.api_sync_status === 'success' ? (
                      <CheckCircle2 className="w-5 h-5 text-green-400" />
                    ) : selectedMessage.api_sync_status === 'pending' ? (
                      <AlertCircle className="w-5 h-5 text-yellow-400" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-red-400" />
                    )}
                    <span className={'font-medium ' + (selectedMessage.api_sync_status === 'success' ? 'text-green-400' : selectedMessage.api_sync_status === 'pending' ? 'text-yellow-400' : 'text-red-400')}>
                      {selectedMessage.api_sync_status === 'success'
                        ? 'Sincronizado correctamente'
                        : selectedMessage.api_sync_status === 'pending'
                          ? 'Pendiente de sincronización'
                          : 'Error en sincronización'}
                    </span>
                  </div>

                  {selectedMessage.api_sync_status === 'failed' && (
                    <>
                      <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 mb-3">
                        <p className="text-sm text-red-400 mb-1">
                          <strong>Error:</strong> {selectedMessage.api_error_message || 'Error desconocido'}
                        </p>
                        <p className="text-xs text-red-400">
                          Intentos: {selectedMessage.api_sync_attempts}
                        </p>
                        {selectedMessage.last_sync_attempt && (
                          <p className="text-xs text-red-400">
                            Último intento: {new Date(selectedMessage.last_sync_attempt).toLocaleString('es-ES')}
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => retrySync(selectedMessage)}
                        disabled={retrying === selectedMessage.id}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {retrying === selectedMessage.id ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            Reenviando...
                          </>
                        ) : (
                          <>
                            <RefreshCw className="w-4 h-4" />
                            Reenviar al CRM
                          </>
                        )}
                      </button>
                    </>
                  )}
                </div>

                <div className="border-t border-white/10 pt-4">
                  <label className="text-sm text-gray-400 mb-1 block">Fecha de recepción</label>
                  <p className="text-white">{new Date(selectedMessage.created_at).toLocaleString('es-ES')}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-gray-400">
              <Mail className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>Selecciona un mensaje para ver los detalles</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
