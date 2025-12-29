import { NavLink, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  FolderKanban, 
  Receipt, 
  FileText, 
  Users, 
  Settings, 
  LogOut,
  Bell,
  History,
  Package
} from 'lucide-react';
import { cn } from '../utils/cn';

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Proyectos', href: '/projects', icon: FolderKanban },
  { name: 'Gastos', href: '/expenses', icon: Receipt },
  { name: 'Documentos', href: '/documents', icon: FileText },
  { name: 'Catálogo', href: '/catalog', icon: Package },
  { name: 'Notificaciones', href: '/notifications', icon: Bell },
  { name: 'Auditoría', href: '/audit', icon: History },
  { name: 'Usuarios', href: '/users', icon: Users },
  { name: 'Configuración', href: '/settings', icon: Settings },
];

export function Sidebar() {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex h-full w-64 flex-col bg-slate-900 text-white">
      <div className="flex h-14 sm:h-16 items-center justify-center border-b border-slate-800 px-4">
        <h1 className="text-lg sm:text-xl font-bold tracking-wider truncate">CONTROL</h1>
      </div>
      <nav className="flex-1 space-y-1 px-2 py-3 sm:py-4 overflow-y-auto">
        {navigation.map((item) => (
          <NavLink
            key={item.name}
            to={item.href}
            className={({ isActive }) =>
              cn(
                isActive
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white',
                'group flex items-center rounded-md px-2 py-2 text-xs sm:text-sm font-medium transition-colors'
              )
            }
          >
            <item.icon
              className="mr-2 sm:mr-3 h-4 w-4 sm:h-5 sm:w-5 flex-shrink-0"
              aria-hidden="true"
            />
            <span className="truncate">{item.name}</span>
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-slate-800 p-3 sm:p-4">
        <button 
          onClick={handleLogout}
          className="group flex w-full items-center rounded-md px-2 py-2 text-xs sm:text-sm font-medium text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
        >
          <LogOut className="mr-2 sm:mr-3 h-4 w-4 sm:h-5 sm:w-5 flex-shrink-0" />
          <span className="truncate">Cerrar Sesión</span>
        </button>
      </div>
    </div>
  );
}
