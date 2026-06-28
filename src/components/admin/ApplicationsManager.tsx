import { useEffect, useState } from 'react';
import { Plus, Edit, Trash2, Save, X, Eye, EyeOff, ExternalLink, Image } from 'lucide-react';
import { neonDb } from '../../lib/neonDatabase';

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
  created_at: string;
  updated_at: string;
}

interface ApplicationFormData {
  title: string;
  description: string;
  demo_url: string;
  demo_username: string;
  demo_password: string;
  image_url: string;
  gradient: string;
  is_active: boolean;
  display_order: number;
}

export default function ApplicationsManager() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<ApplicationFormData>({
    title: '',
    description: '',
    demo_url: '',
    demo_username: '',
    demo_password: '',
    image_url: '',
    gradient: 'from-cyan-500 to-blue-500',
    is_active: true,
    display_order: 0,
  });

  const gradients = [
    { value: 'from-cyan-500 to-blue-500', label: 'Cyan a Azul' },
    { value: 'from-blue-500 to-cyan-500', label: 'Azul a Cyan' },
    { value: 'from-cyan-600 to-blue-600', label: 'Cyan Oscuro a Azul Oscuro' },
    { value: 'from-blue-600 to-cyan-600', label: 'Azul Oscuro a Cyan Oscuro' },
    { value: 'from-cyan-500 to-blue-600', label: 'Cyan a Azul Oscuro' },
    { value: 'from-blue-500 to-cyan-600', label: 'Azul a Cyan Oscuro' },
    { value: 'from-sky-500 to-blue-600', label: 'Sky a Azul Profundo' },
    { value: 'from-cyan-400 to-blue-700', label: 'Cyan Claro a Azul Profundo' },
    { value: 'from-blue-400 to-cyan-700', label: 'Azul Claro a Cyan Profundo' },
    { value: 'from-indigo-500 to-cyan-500', label: 'Índigo a Cyan' },
    { value: 'from-cyan-600 via-blue-600 to-indigo-700', label: 'Cyan > Azul > Índigo' },
    { value: 'from-slate-800 to-blue-700', label: 'Slate Oscuro a Azul' },
    { value: 'from-slate-900 to-blue-800', label: 'Slate Noche a Azul Noche' },
    { value: 'from-blue-900 via-slate-800 to-cyan-700', label: 'Azul Noche > Slate > Cyan' },
    { value: 'from-slate-700 via-blue-700 to-cyan-600', label: 'Slate > Azul > Cyan' },
    { value: 'from-cyan-700 to-blue-900', label: 'Cyan Intenso a Azul Marino' },
  ];

  useEffect(() => {
    void loadApplications();
  }, []);

  const loadApplications = async () => {
    try {
      const { data, error } = await neonDb.select<Application>('applications', {
        order: { column: 'display_order', ascending: true },
      });

      if (error) throw error;
      setApplications(data || []);
    } catch (error) {
      console.error('Error loading applications:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editingId) {
        const { error } = await neonDb.update(
          'applications',
          [{ column: 'id', op: 'eq', value: editingId }],
          {
            ...formData,
            demo_username: formData.demo_username || null,
            demo_password: formData.demo_password || null,
            image_url: formData.image_url || null,
            updated_at: new Date().toISOString(),
          }
        );

        if (error) throw error;
      } else {
        const { error } = await neonDb.insert('applications', [
          {
            ...formData,
            demo_username: formData.demo_username || null,
            demo_password: formData.demo_password || null,
            image_url: formData.image_url || null,
          },
        ]);

        if (error) throw error;
      }

      resetForm();
      void loadApplications();
    } catch (error) {
      console.error('Error saving application:', error);
    }
  };

  const editApplication = (app: Application) => {
    setFormData({
      title: app.title,
      description: app.description,
      demo_url: app.demo_url,
      demo_username: app.demo_username || '',
      demo_password: app.demo_password || '',
      image_url: app.image_url || '',
      gradient: app.gradient,
      is_active: app.is_active,
      display_order: app.display_order,
    });
    setEditingId(app.id);
    setIsEditing(true);
  };

  const deleteApplication = async (id: string) => {
    if (!confirm('¿Estás seguro de eliminar esta aplicación?')) return;

    try {
      const { error } = await neonDb.delete('applications', [{ column: 'id', op: 'eq', value: id }]);

      if (error) throw error;
      void loadApplications();
    } catch (error) {
      console.error('Error deleting application:', error);
    }
  };

  const toggleActive = async (id: string, currentStatus: boolean) => {
    try {
      const { error } = await neonDb.update(
        'applications',
        [{ column: 'id', op: 'eq', value: id }],
        { is_active: !currentStatus }
      );

      if (error) throw error;
      void loadApplications();
    } catch (error) {
      console.error('Error toggling application status:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      demo_url: '',
      demo_username: '',
      demo_password: '',
      image_url: '',
      gradient: 'from-cyan-500 to-blue-500',
      is_active: true,
      display_order: 0,
    });
    setEditingId(null);
    setIsEditing(false);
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
        <h2 className="text-2xl font-bold">Gestión de Aplicaciones Demo</h2>
        {!isEditing && (
          <button
            onClick={() => setIsEditing(true)}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-500 text-white rounded-lg hover:from-cyan-600 hover:to-blue-600 transition-all"
          >
            <Plus className="w-5 h-5" />
            Nueva Aplicación
          </button>
        )}
      </div>

      {isEditing && (
        <div className="bg-white/5 border border-white/10 rounded-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-semibold">
              {editingId ? 'Editar Aplicación' : 'Nueva Aplicación'}
            </h3>
            <button
              onClick={resetForm}
              className="p-2 hover:bg-white/10 rounded-lg transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-200 mb-2">
                  Título *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  placeholder="Nombre de la aplicación"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-200 mb-2">
                  URL de Demo *
                </label>
                <input
                  type="url"
                  required
                  value={formData.demo_url}
                  onChange={(e) => setFormData({ ...formData, demo_url: e.target.value })}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  placeholder="https://demo.ejemplo.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-200 mb-2">
                Descripción *
              </label>
              <textarea
                required
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 resize-none"
                placeholder="Descripción de la aplicación"
              />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-200 mb-2">
                  Usuario de Prueba (opcional)
                </label>
                <input
                  type="text"
                  value={formData.demo_username}
                  onChange={(e) => setFormData({ ...formData, demo_username: e.target.value })}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  placeholder="usuario@demo.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-200 mb-2">
                  Contraseña de Prueba (opcional)
                </label>
                <input
                  type="text"
                  value={formData.demo_password}
                  onChange={(e) => setFormData({ ...formData, demo_password: e.target.value })}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  placeholder="contraseña123"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-200 mb-2">
                Imagen de la aplicación (URL pública, opcional)
              </label>
              <input
                type="url"
                value={formData.image_url}
                onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                placeholder="https://ejemplo.com/imagen.jpg"
              />
              <p className="text-xs text-gray-400 mt-2">
                Por ahora usamos URLs públicas. El almacenamiento de archivos queda para una fase posterior.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-200 mb-2">
                  Gradiente de Fondo
                </label>
                <select
                  value={formData.gradient}
                  onChange={(e) => setFormData({ ...formData, gradient: e.target.value })}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  {gradients.map((g) => (
                    <option key={g.value} value={g.value} style={{ color: '#0f172a', backgroundColor: '#ffffff' }}>
                      {g.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-200 mb-2">
                  Orden de visualización
                </label>
                <input
                  type="number"
                  value={formData.display_order}
                  onChange={(e) => setFormData({ ...formData, display_order: parseInt(e.target.value) })}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              <div className="flex items-end">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="w-4 h-4 text-cyan-500 rounded focus:ring-cyan-500"
                  />
                  <span className="text-sm text-gray-200">Aplicación activa</span>
                </label>
              </div>
            </div>

            <div className={`p-4 rounded-lg bg-gradient-to-br ${formData.gradient} border border-white/10`}>
              <h4 className="font-semibold text-white mb-2">Vista Previa</h4>
              <p className="text-white/90 text-sm mb-2">{formData.title || 'Título de la aplicación'}</p>
              <p className="text-white/80 text-xs">{formData.description || 'Descripción de la aplicación'}</p>
              {formData.image_url && (
                <div className="mt-2">
                  <img
                    src={formData.image_url}
                    alt="Preview"
                    className="w-full h-32 object-cover rounded"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                </div>
              )}
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                className="flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-cyan-500 to-blue-500 text-white rounded-lg hover:from-cyan-600 hover:to-blue-600 transition-all"
              >
                <Save className="w-5 h-5" />
                {editingId ? 'Actualizar' : 'Crear'} Aplicación
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="px-6 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-all"
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {applications.length === 0 ? (
          <div className="col-span-full text-center py-12 text-gray-400 bg-white/5 border border-white/10 rounded-lg">
            <p>No hay aplicaciones configuradas todavía</p>
          </div>
        ) : (
          applications.map((app) => (
            <div
              key={app.id}
              className="bg-white/5 border border-white/10 rounded-lg overflow-hidden hover:bg-white/10 transition-all"
            >
              <div className={`h-40 bg-gradient-to-br ${app.gradient} relative overflow-hidden`}>
                {app.image_url ? (
                  <img
                    src={app.image_url}
                    alt={app.title}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Image className="w-16 h-16 text-white opacity-30" />
                  </div>
                )}
                <div className="absolute top-2 right-2 flex gap-2">
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${
                      app.is_active
                        ? 'bg-green-500/80 text-white'
                        : 'bg-gray-500/80 text-white'
                    }`}
                  >
                    {app.is_active ? 'Activo' : 'Inactivo'}
                  </span>
                </div>
              </div>
              <div className="p-4">
                <h3 className="font-bold text-lg mb-2">{app.title}</h3>
                <p className="text-gray-300 text-sm mb-3 line-clamp-2">{app.description}</p>

                {(app.demo_username || app.demo_password) && (
                  <div className="bg-white/5 rounded p-2 mb-3 text-xs">
                    {app.demo_username && (
                      <div className="flex justify-between">
                        <span className="text-gray-400">Usuario:</span>
                        <span className="font-mono">{app.demo_username}</span>
                      </div>
                    )}
                    {app.demo_password && (
                      <div className="flex justify-between">
                        <span className="text-gray-400">Contraseña:</span>
                        <span className="font-mono">{app.demo_password}</span>
                      </div>
                    )}
                  </div>
                )}

                <a
                  href={app.demo_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-cyan-400 hover:text-cyan-300 text-sm mb-3"
                >
                  <ExternalLink className="w-4 h-4" />
                  Ver Demo
                </a>

                <div className="flex gap-2 pt-3 border-t border-white/10">
                  <button
                    onClick={() => toggleActive(app.id, app.is_active)}
                    className="p-2 bg-white/10 hover:bg-white/20 rounded-lg transition-all flex-1"
                    title={app.is_active ? 'Desactivar' : 'Activar'}
                  >
                    {app.is_active ? <EyeOff className="w-4 h-4 mx-auto" /> : <Eye className="w-4 h-4 mx-auto" />}
                  </button>
                  <button
                    onClick={() => editApplication(app)}
                    className="p-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 rounded-lg transition-all flex-1"
                  >
                    <Edit className="w-4 h-4 mx-auto" />
                  </button>
                  <button
                    onClick={() => deleteApplication(app.id)}
                    className="p-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg transition-all flex-1"
                  >
                    <Trash2 className="w-4 h-4 mx-auto" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
