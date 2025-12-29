import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { projectsAPI, budgetsAPI, expensesAPI } from '../../api/client';
import { DollarSign, TrendingUp, AlertTriangle, CheckCircle } from 'lucide-react';

export function ProjectOverview() {
  const { id } = useParams<{ id: string }>();
  const projectId = parseInt(id || '0');

  const { data: project } = useQuery({
    queryKey: ['projects', projectId],
    queryFn: () => projectsAPI.getById(projectId),
    enabled: !!projectId
  });

  const { data: budgetsData } = useQuery({
    queryKey: ['budgets', projectId],
    queryFn: () => budgetsAPI.getByProject(projectId),
    enabled: !!projectId
  });

  const { data: expensesSummary } = useQuery({
    queryKey: ['expenses-summary', projectId],
    queryFn: () => expensesAPI.getSummary(projectId),
    enabled: !!projectId
  });

  const projectData = project?.data;
  const budgetsList = budgetsData?.data || [];
  const summary = expensesSummary?.data || { total: 0, pending: 0, authorized: 0, paid: 0 };

  // Calcular presupuesto total
  const totalBudget = budgetsList.reduce((sum: number, b: any) => sum + (b.total || 0), 0);
  const totalSpent = summary.paid || 0;
  const totalCommitted = summary.authorized || 0;
  const remaining = totalBudget - totalSpent - totalCommitted;
  const spentPercentage = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

  if (!projectData) {
    return <div>Cargando...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">{projectData.name}</h2>
        <p className="text-gray-500">{projectData.address}</p>
        <div className="flex items-center gap-4 mt-2">
          <span className={`inline-flex px-3 py-1 text-sm font-semibold rounded-full ${
            projectData.status === 'En progreso' 
              ? 'bg-green-100 text-green-800'
              : projectData.status === 'Planeación'
              ? 'bg-blue-100 text-blue-800'
              : 'bg-gray-100 text-gray-800'
          }`}>
            {projectData.status}
          </span>
          <span className="text-sm text-gray-500">
            Inicio: {new Date(projectData.start_date).toLocaleDateString('es-MX')}
          </span>
          {projectData.end_date && (
            <span className="text-sm text-gray-500">
              Fin: {new Date(projectData.end_date).toLocaleDateString('es-MX')}
            </span>
          )}
        </div>
      </div>

      {/* KPIs Financieros */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Presupuesto Total</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">
                ${(totalBudget / 1000000).toFixed(2)}M
              </p>
              <p className="text-xs text-gray-500 mt-1">MXN</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-lg">
              <DollarSign className="w-5 h-5 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Gastado</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">
                ${(totalSpent / 1000000).toFixed(2)}M
              </p>
              <p className="text-xs text-green-600 mt-1">{spentPercentage.toFixed(1)}% del presupuesto</p>
            </div>
            <div className="p-3 bg-green-100 rounded-lg">
              <CheckCircle className="w-5 h-5 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Comprometido</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">
                ${(totalCommitted / 1000000).toFixed(2)}M
              </p>
              <p className="text-xs text-yellow-600 mt-1">Autorizado</p>
            </div>
            <div className="p-3 bg-yellow-100 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-yellow-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Disponible</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">
                ${(remaining / 1000000).toFixed(2)}M
              </p>
              <p className={`text-xs mt-1 ${remaining < 0 ? 'text-red-600' : 'text-gray-500'}`}>
                {remaining < 0 ? 'Sobregiro' : 'Remanente'}
              </p>
            </div>
            <div className={`p-3 rounded-lg ${remaining < 0 ? 'bg-red-100' : 'bg-purple-100'}`}>
              <TrendingUp className={`w-5 h-5 ${remaining < 0 ? 'text-red-600' : 'text-purple-600'}`} />
            </div>
          </div>
        </div>
      </div>

      {/* Barra de progreso financiero */}
      <div className="bg-white p-6 rounded-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Ejecución Presupuestal</h3>
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-500">Gastado</span>
            <span className="font-medium">${totalSpent.toLocaleString('es-MX')}</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
            <div className="h-full flex">
              <div 
                className="bg-green-500 h-full" 
                style={{ width: `${Math.min(spentPercentage, 100)}%` }}
                title={`Gastado: ${spentPercentage.toFixed(1)}%`}
              />
              <div 
                className="bg-yellow-500 h-full" 
                style={{ width: `${Math.min((totalCommitted / totalBudget) * 100, 100 - spentPercentage)}%` }}
                title={`Comprometido: ${((totalCommitted / totalBudget) * 100).toFixed(1)}%`}
              />
            </div>
          </div>
          <div className="flex items-center justify-between text-xs text-gray-500">
            <span>$0</span>
            <span>${totalBudget.toLocaleString('es-MX')}</span>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-gray-200">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-green-500 rounded-full" />
            <span className="text-sm text-gray-600">Pagado: ${totalSpent.toLocaleString('es-MX')}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-yellow-500 rounded-full" />
            <span className="text-sm text-gray-600">Autorizado: ${totalCommitted.toLocaleString('es-MX')}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-purple-500 rounded-full" />
            <span className="text-sm text-gray-600">Disponible: ${remaining.toLocaleString('es-MX')}</span>
          </div>
        </div>
      </div>

      {/* Avance físico */}
      <div className="bg-white p-6 rounded-lg border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Avance Físico</h3>
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-500">Progreso</span>
            <span className="font-medium text-gray-900">{projectData.progress || 0}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-4">
            <div 
              className="bg-blue-600 h-4 rounded-full transition-all" 
              style={{ width: `${projectData.progress || 0}%` }}
            />
          </div>
        </div>
      </div>

      {/* Resumen de presupuestos */}
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Presupuestos Activos</h3>
        </div>
        <div className="divide-y divide-gray-200">
          {budgetsList.length === 0 ? (
            <div className="p-6 text-center text-gray-500">
              No hay presupuestos registrados
            </div>
          ) : (
            budgetsList.map((budget: any) => (
              <div key={budget.id} className="p-6 flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-gray-900">{budget.name}</h4>
                  <p className="text-sm text-gray-500 mt-1">
                    {budget.description || 'Sin descripción'}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    Creado: {new Date(budget.created_at).toLocaleDateString('es-MX')}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-semibold text-gray-900">
                    ${budget.total?.toLocaleString('es-MX')}
                  </p>
                  <p className="text-sm text-gray-500">
                    Subtotal: ${budget.subtotal?.toLocaleString('es-MX')}
                  </p>
                  <p className="text-xs text-gray-400">
                    IVA: ${budget.iva?.toLocaleString('es-MX')}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
