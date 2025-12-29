import { useParams, NavLink, Outlet, Link } from 'react-router-dom';
import { 
  Calendar, 
  MapPin, 
  ArrowLeft, 
  PieChart, 
  Receipt, 
  FileText, 
  Users, 
  BarChart3 
} from 'lucide-react';
import { cn } from '../utils/cn';

// Mock data - In a real app, fetch this based on ID
const project = {
  id: 1,
  name: 'Residencial Las Lomas',
  address: 'Av. Reforma 123, Lomas de Chapultepec, CDMX',
  status: 'En Progreso',
  startDate: '15 Ene 2024',
  endDate: '30 Jun 2025',
  progress: 75,
};

const tabs = [
  { name: 'Resumen', href: '.', icon: PieChart, end: true },
  { name: 'Presupuesto', href: 'budget', icon: BarChart3 },
  { name: 'Gastos', href: 'expenses', icon: Receipt },
  { name: 'Documentos', href: 'documents', icon: FileText },
  { name: 'Contratistas', href: 'contractors', icon: Users },
];

export function ProjectDetails() {
  useParams();

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="bg-white shadow-sm ring-1 ring-gray-900/5 sm:rounded-xl">
        <div className="px-4 py-4 sm:py-6 sm:px-6 lg:px-8">
          <div className="flex items-start gap-x-2 sm:gap-x-4 mb-4 flex-wrap">
            <Link 
              to="/projects" 
              className="rounded-full p-1 hover:bg-gray-100 text-gray-500 transition-colors flex-shrink-0 mt-1"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div className="flex-1 min-w-0">
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold leading-7 text-gray-900 truncate">
                {project.name}
              </h1>
              <span className="inline-flex items-center rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-700/10 mt-2">
                {project.status}
              </span>
            </div>
          </div>
          
          <div className="flex flex-col gap-2 text-xs sm:text-sm text-gray-500">
            <div className="flex items-center gap-x-2">
              <MapPin className="h-4 w-4 text-gray-400 flex-shrink-0" />
              <span className="truncate">{project.address}</span>
            </div>
            <div className="flex items-center gap-x-2">
              <Calendar className="h-4 w-4 text-gray-400 flex-shrink-0" />
              <span className="truncate">{project.startDate} - {project.endDate}</span>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-t border-gray-200 overflow-x-auto">
          <div className="px-4 sm:px-6 lg:px-8">
            <nav className="-mb-px flex space-x-4 sm:space-x-8 min-w-min" aria-label="Tabs">
              {tabs.map((tab) => (
                <NavLink
                  key={tab.name}
                  to={tab.href}
                  end={tab.end}
                  className={({ isActive }) =>
                    cn(
                      isActive
                        ? 'border-blue-600 text-blue-600'
                        : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700',
                      'group inline-flex items-center border-b-2 py-4 px-1 text-sm font-medium whitespace-nowrap'
                    )
                  }
                >
                  <tab.icon
                    className={cn(
                      'mr-2 h-5 w-5',
                      'text-gray-400 group-hover:text-gray-500'
                    )}
                    aria-hidden="true"
                  />
                  {tab.name}
                </NavLink>
              ))}
            </nav>
          </div>
        </div>
      </div>

      {/* Content */}
      <Outlet />
    </div>
  );
}
