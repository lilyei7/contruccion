import { Plus, BarChart3 } from 'lucide-react';
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { progressAPI, budgetsAPI } from '../api/client';

export function Progress() {
  const { id } = useParams<{ id: string }>();
  const projectId = parseInt(id || '0');
  const queryClient = useQueryClient();
  
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    week: '',
    planned_amount: 0,
    real_amount: 0,
    percent: 0,
    notes: ''
  });

  const { data: progressList, isLoading } = useQuery({
    queryKey: ['progress', projectId],
    queryFn: () => progressAPI.getByProject(projectId),
    enabled: !!projectId
  });

  useQuery({
    queryKey: ['budgets', projectId],
    queryFn: () => budgetsAPI.getByProject(projectId),
    enabled: !!projectId
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => progressAPI.create({ ...data, project_id: projectId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['progress', projectId] });
      setShowForm(false);
      setFormData({
        week: '',
        planned_amount: 0,
        real_amount: 0,
        percent: 0,
        notes: ''
      });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (progressId: number) => progressAPI.delete(progressId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['progress', projectId] });
    }
  });

  const reports = progressList?.data || [];
  const totalPlanned = reports.reduce((sum: number, r: any) => sum + (r.planned_amount || 0), 0);
  const totalExecuted = reports.reduce((sum: number, r: any) => sum + (r.real_amount || 0), 0);
  const avgPercent = reports.length > 0 ? Math.round(reports.reduce((sum: number, r: any) => sum + (r.percent || 0), 0) / reports.length) : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.week && formData.planned_amount > 0) {
      createMutation.mutate(formData);
    }
  };
  return (
    <div className="space-y-6">
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold leading-7 text-gray-900 sm:truncate sm:text-3xl sm:tracking-tight">
            Avances y Reportes
          </h2>
          <p className="mt-1 text-sm text-gray-500">Registra el avance físico y financiero de las obras.</p>
        </div>
        <div className="mt-4 flex sm:ml-4 sm:mt-0">
          <button
            type="button"
            className="inline-flex items-center rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500"
          >
            <Plus className="-ml-0.5 mr-1.5 h-5 w-5" />
            Nuevo Reporte
          </button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <div className="overflow-hidden rounded-lg bg-white px-4 py-5 shadow sm:px-6">
          <dt className="truncate text-sm font-medium text-gray-500">Promedio de Avance</dt>
          <dd className="mt-1 text-3xl font-semibold text-gray-900">{avgPercent}%</dd>
        </div>
        <div className="overflow-hidden rounded-lg bg-white px-4 py-5 shadow sm:px-6">
          <dt className="truncate text-sm font-medium text-gray-500">Total Planeado</dt>
          <dd className="mt-1 text-3xl font-semibold text-gray-900">${totalPlanned.toLocaleString('es-MX', { maximumFractionDigits: 0 })}</dd>
        </div>
        <div className="overflow-hidden rounded-lg bg-white px-4 py-5 shadow sm:px-6">
          <dt className="truncate text-sm font-medium text-gray-500">Ejecutado</dt>
          <dd className="mt-1 text-3xl font-semibold text-gray-900">${totalExecuted.toLocaleString('es-MX', { maximumFractionDigits: 0 })}</dd>
        </div>
      </div>

      {/* Form */}
      {showForm && (
        <div className="rounded-lg bg-white shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Nuevo Reporte de Avance</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="number"
              placeholder="Semana"
              min="1"
              value={formData.week}
              onChange={(e) => setFormData({ ...formData, week: e.target.value })}
              className="rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-indigo-600 sm:text-sm"
              required
            />
            <input
              type="number"
              placeholder="Avance %"
              min="0"
              max="100"
              value={formData.percent}
              onChange={(e) => setFormData({ ...formData, percent: parseInt(e.target.value) || 0 })}
              className="rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-indigo-600 sm:text-sm"
            />
            <input
              type="number"
              placeholder="Monto Planeado"
              value={formData.planned_amount}
              onChange={(e) => setFormData({ ...formData, planned_amount: parseFloat(e.target.value) || 0 })}
              className="rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-indigo-600 sm:text-sm"
              required
            />
            <input
              type="number"
              placeholder="Monto Ejecutado"
              value={formData.real_amount}
              onChange={(e) => setFormData({ ...formData, real_amount: parseFloat(e.target.value) || 0 })}
              className="rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-indigo-600 sm:text-sm"
            />
            <textarea
              placeholder="Notas"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="col-span-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-indigo-600 sm:text-sm"
              rows={3}
            />
            <div className="col-span-full flex gap-2">
              <button
                type="submit"
                disabled={createMutation.isPending}
                className="rounded-md bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                {createMutation.isPending ? 'Guardando...' : 'Guardar'}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-md bg-gray-100 px-3 py-2 text-sm font-semibold text-gray-900 hover:bg-gray-200"
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reports Table */}
      {isLoading ? (
        <div className="text-center py-4">Cargando reportes...</div>
      ) : reports.length === 0 ? (
        <div className="text-center py-8 bg-white rounded shadow text-gray-500">
          No hay reportes de avance registrados
        </div>
      ) : (
        <div className="overflow-x-auto bg-white shadow sm:rounded-md">
          <table className="min-w-full divide-y divide-gray-300">
            <thead className="bg-gray-50">
              <tr>
                <th className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-gray-900">Semana</th>
                <th className="px-3 py-3.5 text-right text-sm font-semibold text-gray-900">Planeado</th>
                <th className="px-3 py-3.5 text-right text-sm font-semibold text-gray-900">Ejecutado</th>
                <th className="px-3 py-3.5 text-center text-sm font-semibold text-gray-900">Avance %</th>
                <th className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Notas</th>
                <th className="relative py-3.5 pl-3 pr-4 sm:pr-6">
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {reports.map((report: any) => (
                <tr key={report.id} className="hover:bg-gray-50">
                  <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-gray-900">Semana {report.week}</td>
                  <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-900 text-right">${report.planned_amount?.toLocaleString('es-MX', { maximumFractionDigits: 0 })}</td>
                  <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-900 text-right">${report.real_amount?.toLocaleString('es-MX', { maximumFractionDigits: 0 })}</td>
                  <td className="whitespace-nowrap px-3 py-4 text-sm text-center">
                    <span className="inline-flex items-center rounded-full bg-green-100 px-3 py-1 text-sm font-medium text-green-800">
                      {report.percent}%
                    </span>
                  </td>
                  <td className="px-3 py-4 text-sm text-gray-500 max-w-xs truncate">{report.notes || '-'}</td>
                  <td className="whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-6">
                    <button
                      onClick={() => {
                        if (confirm('¿Eliminar reporte?')) {
                          deleteMutation.mutate(report.id);
                        }
                      }}
                      className="text-red-600 hover:text-red-900"
                    >
                      Eliminar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Chart Placeholder */}
      <div className="rounded-lg bg-white shadow p-6">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="h-5 w-5 text-indigo-600" />
          <h3 className="text-lg font-semibold text-gray-900">Curva de Avance</h3>
        </div>
        <div className="h-64 flex items-center justify-center bg-gray-50 rounded border border-dashed border-gray-300 text-gray-400">
          Gráfica de avance (Programado vs Real)
        </div>
      </div>
    </div>
  );
}
