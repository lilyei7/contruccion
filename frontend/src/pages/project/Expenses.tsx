import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { expensesAPI, budgetsAPI } from '../../api/client';
import { Plus, Search, Check, DollarSign } from 'lucide-react';

export function ProjectExpenses() {
  const { id: projectId } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showNewExpenseForm, setShowNewExpenseForm] = useState(false);
  const [newExpense, setNewExpense] = useState({
    amount: 0,
    date: new Date().toISOString().split('T')[0],
    budget_item_id: '',
    description: '',
    type: 'material'
  });

  // Obtener presupuestos para seleccionar partidas
  const { data: budgets } = useQuery({
    queryKey: ['budgets', projectId],
    queryFn: () => budgetsAPI.getByProject(Number(projectId)),
    enabled: !!projectId,
    retry: 2,
  });

  // Obtener detalle del primer presupuesto
  const firstBudgetId = budgets?.data?.[0]?.id;
  const { data: budgetDetail } = useQuery({
    queryKey: ['budget-detail', firstBudgetId],
    queryFn: () => budgetsAPI.getById(firstBudgetId!),
    enabled: !!firstBudgetId,
    retry: 2,
  });

  // Obtener gastos del proyecto
  const { data: expenses, isLoading, error: expensesError } = useQuery({
    queryKey: ['expenses', projectId, statusFilter],
    queryFn: () => expensesAPI.getByProject(Number(projectId), 
      statusFilter !== 'all' ? { status: statusFilter } : undefined
    ),
    enabled: !!projectId,
    retry: 2,
  });

  // Obtener resumen de gastos
  const { data: summary } = useQuery({
    queryKey: ['expenses-summary', projectId],
    queryFn: () => expensesAPI.getSummary(Number(projectId)),
    enabled: !!projectId,
    retry: 2,
  });

  // Mutación para crear gasto
  const createMutation = useMutation({
    mutationFn: (data: any) => expensesAPI.create({
      ...data,
      project_id: Number(projectId),
      budget_item_id: data.budget_item_id ? Number(data.budget_item_id) : null
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses', projectId] });
      queryClient.invalidateQueries({ queryKey: ['expenses-summary', projectId] });
      setShowNewExpenseForm(false);
      setNewExpense({
        amount: 0,
        date: new Date().toISOString().split('T')[0],
        budget_item_id: '',
        description: '',
        type: 'material'
      });
    }
  });

  // Mutación para aprobar
  const approveMutation = useMutation({
    mutationFn: (id: number) => expensesAPI.approve(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses', projectId] });
      queryClient.invalidateQueries({ queryKey: ['expenses-summary', projectId] });
    }
  });

  // Mutación para pagar
  const payMutation = useMutation({
    mutationFn: (id: number) => expensesAPI.pay(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses', projectId] });
      queryClient.invalidateQueries({ queryKey: ['expenses-summary', projectId] });
    }
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate(newExpense);
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      'Pendiente': 'bg-yellow-100 text-yellow-800',
      'Autorizado': 'bg-blue-100 text-blue-800',
      'Pagado': 'bg-green-100 text-green-800',
      'Rechazado': 'bg-red-100 text-red-800'
    };
    return styles[status as keyof typeof styles] || 'bg-gray-100 text-gray-800';
  };

  const filteredExpenses = (expenses?.data || []).filter((expense: any) =>
    expense.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    expense.budget_item_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const summaryData = summary?.data || {};

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Gastos</h2>
          <p className="text-gray-500">{filteredExpenses.length} gastos registrados</p>
        </div>
        <button
          onClick={() => setShowNewExpenseForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" />
          Registrar Gasto
        </button>
      </div>

      {/* Resumen */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <p className="text-sm text-gray-500">Total Gastos</p>
          <p className="text-2xl font-bold text-gray-900">
            ${(summaryData.total_amount || 0).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="bg-white p-4 rounded-lg border border-yellow-200 bg-yellow-50">
          <p className="text-sm text-gray-500">Pendientes</p>
          <p className="text-2xl font-bold text-yellow-600">
            ${(summaryData.pending_amount || 0).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-gray-500">{summaryData.pending_count || 0} gastos</p>
        </div>
        <div className="bg-white p-4 rounded-lg border border-blue-200 bg-blue-50">
          <p className="text-sm text-gray-500">Autorizados</p>
          <p className="text-2xl font-bold text-blue-600">
            ${(summaryData.authorized_amount || 0).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-gray-500">{summaryData.authorized_count || 0} gastos</p>
        </div>
        <div className="bg-white p-4 rounded-lg border border-green-200 bg-green-50">
          <p className="text-sm text-gray-500">Pagados</p>
          <p className="text-2xl font-bold text-green-600">
            ${(summaryData.paid_amount || 0).toLocaleString('es-MX', { minimumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-gray-500">{summaryData.paid_count || 0} gastos</p>
        </div>
      </div>

      {/* Filtros */}
      <div className="flex items-center gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Buscar gasto..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">Todos los estados</option>
          <option value="Pendiente">Pendientes</option>
          <option value="Autorizado">Autorizados</option>
          <option value="Pagado">Pagados</option>
        </select>
      </div>

      {/* Formulario nuevo gasto */}
      {showNewExpenseForm && (
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h3 className="text-lg font-semibold mb-4">Registrar Nuevo Gasto</h3>
          <form onSubmit={handleCreate} className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Monto *</label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={newExpense.amount}
                onChange={(e) => setNewExpense({ ...newExpense, amount: parseFloat(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Fecha *</label>
              <input
                type="date"
                required
                value={newExpense.date}
                onChange={(e) => setNewExpense({ ...newExpense, date: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Partida (opcional)</label>
              <select
                value={newExpense.budget_item_id}
                onChange={(e) => setNewExpense({ ...newExpense, budget_item_id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              >
                <option value="">Sin partida específica</option>
                {budgetDetail?.data?.items?.map((item: any) => (
                  <option key={item.id} value={item.id}>
                    {item.code} - {item.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tipo</label>
              <select
                value={newExpense.type}
                onChange={(e) => setNewExpense({ ...newExpense, type: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              >
                <option value="material">Material</option>
                <option value="mano_obra">Mano de Obra</option>
                <option value="equipo">Equipo</option>
                <option value="subcontrato">Subcontrato</option>
                <option value="otro">Otro</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
              <textarea
                value={newExpense.description}
                onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                rows={2}
              />
            </div>
            <div className="col-span-2 flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => setShowNewExpenseForm(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={createMutation.isPending}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {createMutation.isPending ? 'Guardando...' : 'Guardar Gasto'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tabla de gastos */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fecha</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Concepto</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Partida</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Monto</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Estado</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-4 text-center text-gray-500">
                    Cargando gastos...
                  </td>
                </tr>
              ) : filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-4 text-center text-gray-500">
                    No hay gastos registrados
                  </td>
                </tr>
              ) : (
                filteredExpenses.map((expense: any) => (
                  <tr key={expense.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {new Date(expense.date).toLocaleDateString('es-MX')}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">{expense.description || 'Sin descripción'}</div>
                      <div className="text-sm text-gray-500">{expense.type}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {expense.budget_item_code ? (
                        <div>
                          <div className="font-medium">{expense.budget_item_code}</div>
                          <div className="text-xs text-gray-500">{expense.budget_item_name}</div>
                        </div>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900 text-right">
                      ${expense.amount.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusBadge(expense.status)}`}>
                        {expense.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex gap-2 justify-end">
                        {expense.status === 'Pendiente' && (
                          <button
                            onClick={() => approveMutation.mutate(expense.id)}
                            disabled={approveMutation.isPending}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                            title="Autorizar"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        )}
                        {expense.status === 'Autorizado' && (
                          <button
                            onClick={() => payMutation.mutate(expense.id)}
                            disabled={payMutation.isPending}
                            className="p-2 text-green-600 hover:bg-green-50 rounded-lg"
                            title="Marcar como Pagado"
                          >
                            <DollarSign className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
