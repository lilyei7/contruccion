import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { projectsAPI, api } from '../api/client';
import { Building2, DollarSign, TrendingUp, Bell, ArrowRight, History } from 'lucide-react';
import { cn } from '../utils/cn';

export function Dashboard() {
  // Obtener todos los proyectos
  const { data: projects } = useQuery({
    queryKey: ['projects'],
    queryFn: () => projectsAPI.getAll()
  });

  // Obtener conteo de notificaciones
  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['unread-count'],
    queryFn: async () => {
      try {
        const response = await api.get('/notifications/unread-count');
        return response.data?.count || 0;
      } catch (error) {
        console.error('Error fetching unread count:', error);
        return 0;
      }
    },
    refetchInterval: 30000
  });

  // Obtener actividad reciente
  const { data: auditLogs = [] } = useQuery({
    queryKey: ['recent-audit'],
    queryFn: async () => {
      try {
        const response = await api.get('/audit', { params: { limit: 5 } });
        return response.data || [];
      } catch (error) {
        console.error('Error fetching audit logs:', error);
        return [];
      }
    }
  });

  const projectsList = projects?.data || [];
  const activeProjects = projectsList.filter((p: any) => p.status === 'En progreso');
  
  // Calcular métricas globales
  const totalBudget = projectsList.reduce((sum: number, p: any) => sum + (p.budget_total || 0), 0);
  const avgProgress = projectsList.length > 0 
    ? projectsList.reduce((sum: number, p: any) => sum + (p.progress || 0), 0) / projectsList.length 
    : 0;

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-sm sm:text-base text-gray-500">Resumen general de proyectos y actividad</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Proyectos Activos</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{activeProjects.length}</p>
              <p className="text-sm text-gray-500 mt-1">de {projectsList.length} totales</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-lg">
              <Building2 className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Presupuesto Total</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">
                ${(totalBudget / 1000000).toFixed(1)}M
              </p>
              <p className="text-sm text-green-600 mt-1">MXN</p>
            </div>
            <div className="p-3 bg-green-100 rounded-lg">
              <DollarSign className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Avance Promedio</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{avgProgress.toFixed(0)}%</p>
              <p className="text-sm text-gray-500 mt-1">físico general</p>
            </div>
            <div className="p-3 bg-purple-100 rounded-lg">
              <TrendingUp className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Notificaciones</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{unreadCount}</p>
              <p className="text-sm text-gray-500 mt-1">sin leer</p>
            </div>
            <div className={`p-3 rounded-lg ${unreadCount > 0 ? 'bg-red-100' : 'bg-yellow-100'}`}>
              <Bell className={`w-6 h-6 ${unreadCount > 0 ? 'text-red-600' : 'text-yellow-600'}`} />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Proyectos Recientes */}
        <div className="lg:col-span-2 bg-white rounded-lg border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Proyectos Recientes</h2>
              <Link 
                to="/projects" 
                className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1"
              >
                Ver todos <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
          <div className="divide-y divide-gray-200">
            {projectsList.slice(0, 5).map((project: any) => (
              <Link 
                key={project.id}
                to={`/projects/${project.id}`}
                className="p-6 hover:bg-gray-50 transition-colors flex items-center justify-between"
              >
                <div className="flex-1">
                  <h3 className="font-medium text-gray-900">{project.name}</h3>
                  <p className="text-sm text-gray-500 mt-1">{project.address}</p>
                  <div className="flex items-center gap-4 mt-2">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      project.status === 'En progreso' 
                        ? 'bg-green-100 text-green-800'
                        : project.status === 'Planeación'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {project.status}
                    </span>
                    <span className="text-sm text-gray-500">
                      Presupuesto: ${(project.budget_total || 0).toLocaleString('es-MX')}
                    </span>
                  </div>
                </div>
                <div className="ml-4">
                  <div className="w-32">
                    <div className="flex items-center justify-between text-sm text-gray-500 mb-1">
                      <span>Avance</span>
                      <span className="font-medium text-gray-900">{project.progress || 0}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-blue-600 h-2 rounded-full" 
                        style={{ width: `${project.progress || 0}%` }}
                      />
                    </div>
                  </div>
                </div>
              </Link>
            ))}
            {projectsList.length === 0 && (
              <div className="p-6 text-center text-gray-500">
                No hay proyectos registrados
              </div>
            )}
          </div>
        </div>

        {/* Actividad Reciente */}
        <div className="bg-white rounded-lg border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Actividad Reciente</h2>
              <Link 
                to="/audit" 
                className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1"
              >
                Ver todo <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
          <div className="p-6">
            <div className="flow-root">
              <ul className="-mb-8">
                {auditLogs.map((log: any, idx: number) => (
                  <li key={log.id}>
                    <div className="relative pb-8">
                      {idx !== auditLogs.length - 1 && (
                        <span className="absolute left-4 top-4 -ml-px h-full w-0.5 bg-gray-200" aria-hidden="true" />
                      )}
                      <div className="relative flex space-x-3">
                        <div>
                          <span className={cn(
                            "h-8 w-8 rounded-full flex items-center justify-center ring-8 ring-white",
                            log.action === 'CREATE' ? 'bg-green-500' : 
                            log.action === 'DELETE' ? 'bg-red-500' : 'bg-blue-500'
                          )}>
                            <History className="h-5 w-5 text-white" aria-hidden="true" />
                          </span>
                        </div>
                        <div className="flex min-w-0 flex-1 justify-between space-x-4 pt-1.5">
                          <div>
                            <p className="text-sm text-gray-500">
                              {log.action} <span className="font-medium text-gray-900">{log.resource_name}</span>
                            </p>
                          </div>
                          <div className="whitespace-nowrap text-right text-sm text-gray-500">
                            <time>{new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time>
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
                {auditLogs.length === 0 && (
                  <div className="text-center py-8 text-gray-500 text-sm">
                    Sin actividad reciente
                  </div>
                )}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Actividad Reciente */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Tareas Pendientes</h2>
          </div>
          <div className="p-6">
            <p className="text-sm text-gray-500 text-center py-8">
              No hay tareas pendientes
            </p>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Alertas y Notificaciones</h2>
          </div>
          <div className="p-6">
            <p className="text-sm text-gray-500 text-center py-8">
              No hay alertas activas
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
