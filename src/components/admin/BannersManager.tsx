import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Save, X, Eye, EyeOff } from 'lucide-react';
import { neonDb } from '../../lib/neonDatabase';

interface Banner {
  id: string;
  title: string;
  content: string;
  type: string;
  link_url: string | null;
  link_text: string | null;
  background_color: string;
  text_color: string;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

interface BannerFormData {
  title: string;
  content: string;
  type: string;
  link_url: string;
  link_text: string;
  background_color: string;
  text_color: string;
  is_active: boolean;
  display_order: number;
}

export default function BannersManager() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<BannerFormData>({
    title: '',
    content: '',
    type: 'info',
    link_url: '',
    link_text: '',
    background_color: '#3b82f6',
    text_color: '#ffffff',
    is_active: true,
    display_order: 0,
  });

  useEffect(() => {
    void loadBanners();
  }, []);

  const loadBanners = async () => {
    try {
      const { data, error } = await neonDb.select<Banner>('banners', {
        order: { column: 'display_order', ascending: true },
      });

      if (error) throw error;
      setBanners(data || []);
    } catch (error) {
      console.error('Error loading banners:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editingId) {
        const { error } = await neonDb.update(
          'banners',
          [{ column: 'id', op: 'eq', value: editingId }],
          {
            ...formData,
            link_url: formData.link_url || null,
            link_text: formData.link_text || null,
            updated_at: new Date().toISOString(),
          }
        );

        if (error) throw error;
      } else {
        const { error } = await neonDb.insert('banners', [
          {
            ...formData,
            link_url: formData.link_url || null,
            link_text: formData.link_text || null,
          },
        ]);

        if (error) throw error;
      }

      resetForm();
      void loadBanners();
    } catch (error) {
      console.error('Error saving banner:', error);
    }
  };

  const editBanner = (banner: Banner) => {
    setFormData({
      title: banner.title,
      content: banner.content,
      type: banner.type,
      link_url: banner.link_url || '',
      link_text: banner.link_text || '',
      background_color: banner.background_color,
      text_color: banner.text_color,
      is_active: banner.is_active,
      display_order: banner.display_order,
    });
    setEditingId(banner.id);
    setIsEditing(true);
  };

  const deleteBanner = async (id: string) => {
    if (!confirm('¿Estás seguro de eliminar este banner?')) return;

    try {
      const { error } = await neonDb.delete('banners', [{ column: 'id', op: 'eq', value: id }]);

      if (error) throw error;
      void loadBanners();
    } catch (error) {
      console.error('Error deleting banner:', error);
    }
  };

  const toggleActive = async (id: string, currentStatus: boolean) => {
    try {
      const { error } = await neonDb.update(
        'banners',
        [{ column: 'id', op: 'eq', value: id }],
        { is_active: !currentStatus }
      );

      if (error) throw error;
      void loadBanners();
    } catch (error) {
      console.error('Error toggling banner status:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      content: '',
      type: 'info',
      link_url: '',
      link_text: '',
      background_color: '#3b82f6',
      text_color: '#ffffff',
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
        <h2 className="text-2xl font-bold">Gestión de Banners</h2>
        {!isEditing && (
          <button
            onClick={() => setIsEditing(true)}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-500 text-white rounded-lg hover:from-cyan-600 hover:to-blue-600 transition-all"
          >
            <Plus className="w-5 h-5" />
            Nuevo Banner
          </button>
        )}
      </div>

      {isEditing && (
        <div className="bg-white/5 border border-white/10 rounded-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-semibold">
              {editingId ? 'Editar Banner' : 'Nuevo Banner'}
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
                  placeholder="Título del banner"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-200 mb-2">
                  Tipo
                </label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  <option value="info">Información</option>
                  <option value="warning">Advertencia</option>
                  <option value="promo">Promoción</option>
                  <option value="announcement">Anuncio</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-200 mb-2">
                Contenido *
              </label>
              <textarea
                required
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                rows={3}
                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 resize-none"
                placeholder="Contenido del banner"
              />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-200 mb-2">
                  URL del enlace (opcional)
                </label>
                <input
                  type="url"
                  value={formData.link_url}
                  onChange={(e) => setFormData({ ...formData, link_url: e.target.value })}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  placeholder="https://ejemplo.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-200 mb-2">
                  Texto del enlace (opcional)
                </label>
                <input
                  type="text"
                  value={formData.link_text}
                  onChange={(e) => setFormData({ ...formData, link_text: e.target.value })}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  placeholder="Más información"
                />
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-200 mb-2">
                  Color de fondo
                </label>
                <input
                  type="color"
                  value={formData.background_color}
                  onChange={(e) => setFormData({ ...formData, background_color: e.target.value })}
                  className="w-full h-10 bg-white/10 border border-white/20 rounded-lg cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-200 mb-2">
                  Color de texto
                </label>
                <input
                  type="color"
                  value={formData.text_color}
                  onChange={(e) => setFormData({ ...formData, text_color: e.target.value })}
                  className="w-full h-10 bg-white/10 border border-white/20 rounded-lg cursor-pointer"
                />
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
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="is_active"
                checked={formData.is_active}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                className="w-4 h-4 text-cyan-500 rounded focus:ring-cyan-500"
              />
              <label htmlFor="is_active" className="text-sm text-gray-200">
                Banner activo (visible en el sitio)
              </label>
            </div>

            <div
              className="p-4 rounded-lg"
              style={{
                backgroundColor: formData.background_color,
                color: formData.text_color,
              }}
            >
              <p className="font-medium mb-1">{formData.title || 'Título del banner'}</p>
              <p className="text-sm">{formData.content || 'Contenido del banner'}</p>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                className="flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-cyan-500 to-blue-500 text-white rounded-lg hover:from-cyan-600 hover:to-blue-600 transition-all"
              >
                <Save className="w-5 h-5" />
                {editingId ? 'Actualizar' : 'Crear'} Banner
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

      <div className="space-y-4">
        {banners.length === 0 ? (
          <div className="text-center py-12 text-gray-400 bg-white/5 border border-white/10 rounded-lg">
            <p>No hay banners configurados todavía</p>
          </div>
        ) : (
          banners.map((banner) => (
            <div
              key={banner.id}
              className="bg-white/5 border border-white/10 rounded-lg p-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-semibold text-lg">{banner.title}</h3>
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        banner.is_active
                          ? 'bg-green-500/20 text-green-400'
                          : 'bg-gray-500/20 text-gray-400'
                      }`}
                    >
                      {banner.is_active ? 'Activo' : 'Inactivo'}
                    </span>
                    <span className="px-2 py-1 bg-blue-500/20 text-blue-400 rounded-full text-xs">
                      {banner.type}
                    </span>
                  </div>
                  <p className="text-gray-300 mb-3">{banner.content}</p>
                  <div
                    className="p-3 rounded-lg text-sm mb-2"
                    style={{
                      backgroundColor: banner.background_color,
                      color: banner.text_color,
                    }}
                  >
                    <p className="font-medium">{banner.title}</p>
                    <p>{banner.content}</p>
                  </div>
                  {banner.link_url && (
                    <a
                      href={banner.link_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-cyan-400 hover:text-cyan-300 text-sm"
                    >
                      {banner.link_text || banner.link_url}
                    </a>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => toggleActive(banner.id, banner.is_active)}
                    className="p-2 bg-white/10 hover:bg-white/20 rounded-lg transition-all"
                    title={banner.is_active ? 'Desactivar' : 'Activar'}
                  >
                    {banner.is_active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() => editBanner(banner)}
                    className="p-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 rounded-lg transition-all"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => deleteBanner(banner.id)}
                    className="p-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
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
