import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard, Users, Briefcase, Building2, Package,
  UserCog, Settings, Music
} from 'lucide-react';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/clientes', label: 'Clientes', icon: Users },
  { to: '/oportunidades', label: 'Oportunidades', icon: Briefcase },
  { divider: true, label: 'Mantenedores' },
  { to: '/salones', label: 'Salones', icon: Building2 },
  { to: '/items', label: 'Catálogo de items', icon: Package },
  { to: '/usuarios', label: 'Usuarios', icon: UserCog },
  { to: '/configuracion', label: 'Configuración', icon: Settings },
];

export default function Layout() {
  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col">
        <div className="h-16 flex items-center px-6 border-b border-gray-200">
          <Music className="w-6 h-6 text-brand-600 mr-2" />
          <div>
            <div className="font-semibold text-gray-900">Dancefloor CRM</div>
            <div className="text-xs text-gray-500">Grupo Almacruz</div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item, idx) => {
            if ('divider' in item) {
              return (
                <div key={idx} className="pt-4 pb-2 px-3">
                  <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                    {item.label}
                  </div>
                </div>
              );
            }
            const Icon = item.icon!;
            return (
              <NavLink
                key={item.to}
                to={item.to!}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-brand-50 text-brand-700'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`
                }
              >
                <Icon className="w-4 h-4 mr-3" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-gray-200 p-4">
          <div className="text-xs text-gray-500">Modo administrador</div>
          <div className="text-sm font-medium text-gray-900">Sin login (MVP)</div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
