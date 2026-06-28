import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, MessageSquare, FileText, Image, LayoutDashboard, Smartphone, FileEdit, BarChart3 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import Logo from '../components/Logo';
import MessagesManager from '../components/admin/MessagesManager';
import QuotationsManager from '../components/admin/QuotationsManager';
import BannersManager from '../components/admin/BannersManager';
import ApplicationsManager from '../components/admin/ApplicationsManager';
import PageSectionsEditor from '../components/admin/PageSectionsEditor';
import AnalyticsDashboard from '../components/admin/AnalyticsDashboard';

type TabType = 'overview' | 'messages' | 'quotations' | 'banners' | 'applications' | 'pages' | 'analytics';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const tabs = [
    { id: 'overview' as TabType, label: 'Resumen', icon: LayoutDashboard },
    { id: 'pages' as TabType, label: 'Contenido', icon: FileEdit },
    { id: 'messages' as TabType, label: 'Mensajes', icon: MessageSquare },
    { id: 'quotations' as TabType, label: 'Cotizaciones', icon: FileText },
    { id: 'applications' as TabType, label: 'Aplicaciones', icon: Smartphone },
    { id: 'banners' as TabType, label: 'Banners', icon: Image },
    { id: 'analytics' as TabType, label: 'Analítica', icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      <header className="bg-white/10 backdrop-blur-lg border-b border-white/20">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Logo className="h-10" />
              <div className="h-8 w-px bg-white/20" />
              <h1 className="text-xl font-bold text-white">Panel de Administración</h1>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-sm text-gray-300">{user?.email}</p>
              </div>
              <button
                onClick={handleSignOut}
                className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-all"
              >
                <LogOut className="w-4 h-4" />
                Salir
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl border border-white/20 overflow-hidden">
          <div className="border-b border-white/20">
            <nav className="flex">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-6 py-4 font-medium transition-all ${
                      activeTab === tab.id
                        ? 'bg-white/20 text-white border-b-2 border-cyan-400'
                        : 'text-gray-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="p-6">
            {activeTab === 'overview' && (
              <div className="text-white">
                <h2 className="text-2xl font-bold mb-6">Bienvenido al Panel de Administración</h2>
                <p className="text-gray-300 mb-8">Gestiona todo el contenido de tu sitio web desde aquí, tipo WordPress</p>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div className="bg-gradient-to-br from-cyan-500/20 to-blue-500/20 p-6 rounded-xl border border-cyan-500/30">
                    <FileEdit className="w-10 h-10 text-cyan-400 mb-3" />
                    <h3 className="text-lg font-semibold mb-2">Contenido</h3>
                    <p className="text-gray-300 text-sm">Edita todas las secciones de la página principal</p>
                  </div>
                  <div className="bg-gradient-to-br from-blue-500/20 to-cyan-500/20 p-6 rounded-xl border border-blue-500/30">
                    <MessageSquare className="w-10 h-10 text-blue-400 mb-3" />
                    <h3 className="text-lg font-semibold mb-2">Mensajes</h3>
                    <p className="text-gray-300 text-sm">Gestiona mensajes y reenvía al CRM si es necesario</p>
                  </div>
                  <div className="bg-gradient-to-br from-cyan-600/20 to-blue-600/20 p-6 rounded-xl border border-cyan-600/30">
                    <FileText className="w-10 h-10 text-cyan-300 mb-3" />
                    <h3 className="text-lg font-semibold mb-2">Cotizaciones</h3>
                    <p className="text-gray-300 text-sm">Revisa y reenvía cotizaciones al CRM</p>
                  </div>
                  <div className="bg-gradient-to-br from-blue-600/20 to-cyan-600/20 p-6 rounded-xl border border-blue-600/30">
                    <Smartphone className="w-10 h-10 text-blue-300 mb-3" />
                    <h3 className="text-lg font-semibold mb-2">Aplicaciones</h3>
                    <p className="text-gray-300 text-sm">Gestiona las aplicaciones demo del sitio</p>
                  </div>
                  <div className="bg-gradient-to-br from-cyan-500/20 to-blue-600/20 p-6 rounded-xl border border-cyan-500/30">
                    <Image className="w-10 h-10 text-cyan-400 mb-3" />
                    <h3 className="text-lg font-semibold mb-2">Banners</h3>
                    <p className="text-gray-300 text-sm">Configura banners promocionales</p>
                  </div>
                </div>
              </div>
            )}
            {activeTab === 'pages' && <PageSectionsEditor />}
            {activeTab === 'messages' && <MessagesManager />}
            {activeTab === 'quotations' && <QuotationsManager />}
            {activeTab === 'applications' && <ApplicationsManager />}
            {activeTab === 'banners' && <BannersManager />}
            {activeTab === 'analytics' && <AnalyticsDashboard />}
          </div>
        </div>
      </div>
    </div>
  );
}
