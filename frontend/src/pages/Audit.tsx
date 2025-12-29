import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Eye, Download } from 'lucide-react';
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:3002/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export function Audit() {
  const [filters, setFilters] = useState({
    resource_type: '',
    user_id: '',
    limit: 100,
    offset: 0
  });

  const [selectedLog, setSelectedLog] = useState(null);

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['audit', filters],
    queryFn: async () => {
      const response = await api.get('/audit', { params: filters });
      return response.data;
    },
  });

  const getActionColor = (action) => {
    if (action.startsWith('CREATE')) return 'bg-green-100 text-green-800';
    if (action.startsWith('DELETE')) return 'bg-red-100 text-red-800';
    if (action.startsWith('UPDATE')) return 'bg-blue-100 text-blue-800';
    return 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="max-w-6xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Auditoría y Cambios</h1>

      <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tipo de Recurso
            </label>
            <select
              value={filters.resource_type}
              onChange={(e) => setFilters({ ...filters, resource_type: e.target.value, offset: 0 })}
              className="w-full border rounded-lg px-3 py-2"
            >
              <option value="">Todos</option>
              <option value="expense">Gastos</option>
              <option value="project">Proyectos</option>
              <option value="budget">Presupuestos</option>
              <option value="user">Usuarios</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Mostrar
            </label>
            <select
              value={filters.limit}
              onChange={(e) => setFilters({ ...filters, limit: parseInt(e.target.value), offset: 0 })}
              className="w-full border rounded-lg px-3 py-2"
            >
              <option value={50}>Últimos 50</option>
              <option value={100}>Últimos 100</option>
              <option value={200}>Últimos 200</option>
            </select>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-gray-500">Cargando...</div>
      ) : logs.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg text-gray-500">
          No hay registros de auditoría
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Acción</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Recurso</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Usuario</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Fecha</th>
                <th className="px-6 py-3 text-center text-sm font-semibold text-gray-900">Detalles</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getActionColor(log.action)}`}>
                      {log.action}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <div>
                      <p className="font-medium text-gray-900">{log.resource_type}</p>
                      <p className="text-gray-500 text-xs">ID: {log.resource_id}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">{log.username || 'Sistema'}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {new Date(log.created_at).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <button
                      onClick={() => setSelectedLog(log)}
                      className="p-2 hover:bg-gray-200 rounded-lg"
                      title="Ver detalles"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedLog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-96 overflow-auto p-6">
            <h2 className="text-2xl font-bold mb-4">Detalles del cambio</h2>
            
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <p className="text-sm text-gray-600">Acción</p>
                <p className="font-semibold">{selectedLog.action}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Recurso</p>
                <p className="font-semibold">{selectedLog.resource_type}</p>
              </div>
            </div>

            {selectedLog.before_data && (
              <div className="mb-4">
                <p className="text-sm font-semibold text-gray-700 mb-2">Antes:</p>
                <pre className="bg-gray-50 p-3 rounded text-xs overflow-auto max-h-40">
                  {JSON.stringify(JSON.parse(selectedLog.before_data), null, 2)}
                </pre>
              </div>
            )}

            {selectedLog.after_data && (
              <div className="mb-4">
                <p className="text-sm font-semibold text-gray-700 mb-2">Después:</p>
                <pre className="bg-gray-50 p-3 rounded text-xs overflow-auto max-h-40">
                  {JSON.stringify(JSON.parse(selectedLog.after_data), null, 2)}
                </pre>
              </div>
            )}

            <button
              onClick={() => setSelectedLog(null)}
              className="w-full mt-4 px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
