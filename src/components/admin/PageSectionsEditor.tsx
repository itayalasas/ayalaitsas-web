/* eslint-disable @typescript-eslint/no-explicit-any, no-case-declarations */
import { useState, useEffect } from 'react';
import { Save, Eye, EyeOff, Edit, MoveUp, MoveDown } from 'lucide-react';
import { neonDb } from '../../lib/neonDatabase';

interface PageSection {
  id: string;
  section_key: string;
  title: string;
  subtitle: string | null;
  content: any;
  is_visible: boolean;
  display_order: number;
  updated_at: string;
}

const REQUIRED_SECTIONS = [
  {
    section_key: 'contact',
    title: 'Hablemos de tu proyecto',
    subtitle: 'Cuéntanos qué necesitas y te ayudamos a definir el siguiente paso',
    content: {
      info: [
        { label: 'Email', value: 'info@ayalait.com.uy' },
        { label: 'Teléfono', value: '+598 92 519 111' },
        { label: 'Ubicación', value: 'Montevideo - Uruguay' },
      ],
    },
    is_visible: true,
    display_order: 7,
  },
  {
    section_key: 'footer',
    title: 'Pie de firma',
    subtitle: 'Configuración del pie de página',
    content: {
      year: new Date().getFullYear(),
    },
    is_visible: true,
    display_order: 8,
  },
];

export default function PageSectionsEditor() {
  const [sections, setSections] = useState<PageSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingSection, setEditingSection] = useState<PageSection | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    subtitle: '',
    content: {} as any,
  });

  useEffect(() => {
    void loadSections();
  }, []);

  const loadSections = async () => {
    try {
      const { data, error } = await neonDb.select<PageSection>('page_sections', {
        order: { column: 'display_order', ascending: true },
      });

      if (error) throw error;

      const existingKeys = new Set((data || []).map((section) => section.section_key));
      const missingSections = REQUIRED_SECTIONS.filter(
        (section) => !existingKeys.has(section.section_key)
      );

      if (missingSections.length > 0) {
        const { error: upsertError } = await neonDb.upsert('page_sections', missingSections, 'section_key');

        if (upsertError) throw upsertError;

        const { data: refreshedData, error: refreshedError } = await neonDb.select<PageSection>('page_sections', {
          order: { column: 'display_order', ascending: true },
        });

        if (refreshedError) throw refreshedError;
        setSections(refreshedData || []);
        return;
      }

      setSections(data || []);
    } catch (error) {
      console.error('Error loading sections:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleVisibility = async (id: string, currentStatus: boolean) => {
    try {
      const { error } = await neonDb.update(
        'page_sections',
        [{ column: 'id', op: 'eq', value: id }],
        { is_visible: !currentStatus }
      );

      if (error) throw error;
      void loadSections();
    } catch (error) {
      console.error('Error toggling visibility:', error);
    }
  };

  const startEdit = (section: PageSection) => {
    setEditingSection(section);
    setFormData({
      title: section.title,
      subtitle: section.subtitle || '',
      content: section.content || {},
    });
  };

  const saveSection = async () => {
    if (!editingSection) return;

    try {
      const { error } = await neonDb.update(
        'page_sections',
        [{ column: 'id', op: 'eq', value: editingSection.id }],
        {
          title: formData.title,
          subtitle: formData.subtitle || null,
          content: formData.content,
          updated_at: new Date().toISOString(),
        }
      );

      if (error) throw error;
      setEditingSection(null);
      void loadSections();
    } catch (error) {
      console.error('Error saving section:', error);
    }
  };

  const updateOrder = async (id: string, direction: 'up' | 'down') => {
    const currentIndex = sections.findIndex((s) => s.id === id);
    if (currentIndex === -1) return;
    if (direction === 'up' && currentIndex === 0) return;
    if (direction === 'down' && currentIndex === sections.length - 1) return;

    const newIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    const newSections = [...sections];
    [newSections[currentIndex], newSections[newIndex]] = [
      newSections[newIndex],
      newSections[currentIndex],
    ];

    try {
      const updates = newSections.map((section, index) => ({
        id: section.id,
        display_order: index,
      }));

      for (const update of updates) {
        const { error } = await neonDb.update(
          'page_sections',
          [{ column: 'id', op: 'eq', value: update.id }],
          { display_order: update.display_order }
        );

        if (error) throw error;
      }

      void loadSections();
    } catch (error) {
      console.error('Error updating order:', error);
    }
  };

  const renderContentEditor = (sectionKey: string) => {
    const content = formData.content || {};

    switch (sectionKey) {
      case 'hero':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-200 mb-2">Badge</label>
              <input
                type="text"
                value={content.badge || ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    content: { ...content, badge: e.target.value },
                  })
                }
                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-200 mb-2">
                Botón Principal
              </label>
              <input
                type="text"
                value={content.cta_primary || ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    content: { ...content, cta_primary: e.target.value },
                  })
                }
                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-200 mb-2">
                Botón Secundario
              </label>
              <input
                type="text"
                value={content.cta_secondary || ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    content: { ...content, cta_secondary: e.target.value },
                  })
                }
                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white"
              />
            </div>
          </div>
        );

      case 'features':
        const items = content.items || [];
        return (
          <div className="space-y-4">
            {items.map((item: any, index: number) => (
              <div key={index} className="grid grid-cols-2 gap-4 p-4 bg-white/5 rounded-lg">
                <div>
                  <label className="block text-sm font-medium text-gray-200 mb-2">Número</label>
                  <input
                    type="text"
                    value={item.number || ''}
                    onChange={(e) => {
                      const newItems = [...items];
                      newItems[index] = { ...item, number: e.target.value };
                      setFormData({
                        ...formData,
                        content: { ...content, items: newItems },
                      });
                    }}
                    className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-200 mb-2">Etiqueta</label>
                  <input
                    type="text"
                    value={item.label || ''}
                    onChange={(e) => {
                      const newItems = [...items];
                      newItems[index] = { ...item, label: e.target.value };
                      setFormData({
                        ...formData,
                        content: { ...content, items: newItems },
                      });
                    }}
                    className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white"
                  />
                </div>
              </div>
            ))}
          </div>
        );

      case 'about':
        const aboutItems = content.items || [];
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-200 mb-2">Badge</label>
              <input
                type="text"
                value={content.badge || ''}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    content: { ...content, badge: e.target.value },
                  })
                }
                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white"
              />
            </div>
            {aboutItems.map((item: any, index: number) => (
              <div key={index} className="p-4 bg-white/5 rounded-lg space-y-3">
                <input
                  type="text"
                  placeholder="Título"
                  value={item.title || ''}
                  onChange={(e) => {
                    const newItems = [...aboutItems];
                    newItems[index] = { ...item, title: e.target.value };
                    setFormData({
                      ...formData,
                      content: { ...content, items: newItems },
                    });
                  }}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white"
                />
                <textarea
                  placeholder="Descripción"
                  value={item.description || ''}
                  onChange={(e) => {
                    const newItems = [...aboutItems];
                    newItems[index] = { ...item, description: e.target.value };
                    setFormData({
                      ...formData,
                      content: { ...content, items: newItems },
                    });
                  }}
                  rows={2}
                  className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white resize-none"
                />
              </div>
            ))}
          </div>
        );

      case 'contact':
        const contactInfo = content.info || [];
        return (
          <div className="space-y-4">
            {contactInfo.map((item: any, index: number) => (
              <div key={index} className="grid grid-cols-2 gap-4 p-4 bg-white/5 rounded-lg">
                <div>
                  <label className="block text-sm font-medium text-gray-200 mb-2">Etiqueta</label>
                  <input
                    type="text"
                    value={item.label || ''}
                    onChange={(e) => {
                      const newInfo = [...contactInfo];
                      newInfo[index] = { ...item, label: e.target.value };
                      setFormData({
                        ...formData,
                        content: { ...content, info: newInfo },
                      });
                    }}
                    className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-200 mb-2">Valor</label>
                  <input
                    type="text"
                    value={item.value || ''}
                    onChange={(e) => {
                      const newInfo = [...contactInfo];
                      newInfo[index] = { ...item, value: e.target.value };
                      setFormData({
                        ...formData,
                        content: { ...content, info: newInfo },
                      });
                    }}
                    className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white"
                  />
                </div>
              </div>
            ))}
          </div>
        );

      case 'footer':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-200 mb-2">Año del pie de firma</label>
              <input
                type="number"
                min="2000"
                max="9999"
                value={content.year ?? new Date().getFullYear()}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    content: {
                      ...content,
                      year: Number(e.target.value) || new Date().getFullYear(),
                    },
                  })
                }
                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white"
              />
            </div>
          </div>
        );

      default:
        return (
          <div>
            <label className="block text-sm font-medium text-gray-200 mb-2">Badge</label>
            <input
              type="text"
              value={content.badge || ''}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  content: { ...content, badge: e.target.value },
                })
              }
              className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white"
            />
          </div>
        );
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
        <h2 className="text-2xl font-bold">Editor de Contenido de la Página</h2>
        <p className="text-sm text-gray-400">Edita todas las secciones de tu sitio web</p>
      </div>

      {editingSection ? (
        <div className="bg-white/5 border border-white/10 rounded-lg p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-xl font-bold">
                Editar: {editingSection.section_key.toUpperCase()}
              </h3>
              <p className="text-sm text-gray-400 mt-1">ID: {editingSection.section_key}</p>
            </div>
            <button
              onClick={() => setEditingSection(null)}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-all"
            >
              Cancelar
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-200 mb-2">
                Título Principal
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-200 mb-2">
                Subtítulo (opcional)
              </label>
              <textarea
                value={formData.subtitle}
                onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                rows={3}
                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white resize-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-200 mb-3">
                Contenido Personalizado
              </label>
              {renderContentEditor(editingSection.section_key)}
            </div>

            <div className="flex gap-2 pt-4">
              <button
                onClick={saveSection}
                className="flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-cyan-500 to-blue-500 text-white rounded-lg hover:from-cyan-600 hover:to-blue-600 transition-all"
              >
                <Save className="w-5 h-5" />
                Guardar Cambios
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {sections.map((section, index) => (
            <div
              key={section.id}
              className="bg-white/5 border border-white/10 rounded-lg p-6 hover:bg-white/10 transition-all"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-bold">{section.section_key.toUpperCase()}</h3>
                    <span
                      className={'px-2 py-1 rounded-full text-xs font-medium ' + (section.is_visible ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400')}
                    >
                      {section.is_visible ? 'Visible' : 'Oculto'}
                    </span>
                  </div>
                  <h4 className="text-xl font-semibold mb-1">{section.title}</h4>
                  {section.subtitle && (
                    <p className="text-gray-300 text-sm">{section.subtitle}</p>
                  )}
                  <p className="text-xs text-gray-500 mt-2">
                    Última actualización: {new Date(section.updated_at).toLocaleString('es-ES')}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex flex-col gap-1">
                    <button
                      onClick={() => updateOrder(section.id, 'up')}
                      disabled={index === 0}
                      className="p-2 bg-white/10 hover:bg-white/20 rounded disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                      title="Mover arriba"
                    >
                      <MoveUp className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => updateOrder(section.id, 'down')}
                      disabled={index === sections.length - 1}
                      className="p-2 bg-white/10 hover:bg-white/20 rounded disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                      title="Mover abajo"
                    >
                      <MoveDown className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    onClick={() => toggleVisibility(section.id, section.is_visible)}
                    className="p-3 bg-white/10 hover:bg-white/20 rounded-lg transition-all"
                    title={section.is_visible ? 'Ocultar sección' : 'Mostrar sección'}
                  >
                    {section.is_visible ? (
                      <Eye className="w-5 h-5" />
                    ) : (
                      <EyeOff className="w-5 h-5" />
                    )}
                  </button>

                  <button
                    onClick={() => startEdit(section)}
                    className="p-3 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-400 rounded-lg transition-all"
                  >
                    <Edit className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
