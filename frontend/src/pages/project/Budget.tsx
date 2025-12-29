import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { budgetsAPI, exportAPI } from '../../api/client';
import { Plus, Search, Download, Trash2 } from 'lucide-react';

export function ProjectBudget() {
  const { id: projectId } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [showNewItemForm, setShowNewItemForm] = useState(false);
  const [selectedBudgetId, setSelectedBudgetId] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);
  const [newItem, setNewItem] = useState({
    code: '',
    name: '',
    description: '',
    quantity: 0,
    unit: 'm2',
    unit_price: 0,
    category: 'general'
  });

  // Obtener presupuestos del proyecto
  const { data: budgets, isLoading: budgetsLoading } = useQuery({
    queryKey: ['budgets', projectId],
    queryFn: () => budgetsAPI.getByProject(Number(projectId)),
    enabled: !!projectId
  });

  // Obtener detalle del presupuesto seleccionado
  const { data: budgetDetail, isLoading: detailLoading } = useQuery({
    queryKey: ['budget-detail', selectedBudgetId],
    queryFn: () => budgetsAPI.getById(selectedBudgetId!),
    enabled: !!selectedBudgetId
  });

  // Seleccionar el primer presupuesto automáticamente
  if (budgets?.data && budgets.data.length > 0 && !selectedBudgetId) {
    setSelectedBudgetId(budgets.data[0].id);
  }

  const handleExport = async () => {
    if (!selectedBudgetId) return;
    try {
      setExporting(true);
      const response = await exportAPI.exportBudget(selectedBudgetId);
      const blob = new Blob([response.data], { type: 'text/html' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `presupuesto-${selectedBudgetId}.html`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error al exportar:', error);
      alert('Error al exportar presupuesto');
    } finally {
      setExporting(false);
    }
  };

  // Mutación para agregar partida
  const addItemMutation = useMutation({
    mutationFn: (item: any) => budgetsAPI.addItem(selectedBudgetId!, item),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budget-detail', selectedBudgetId] });
      queryClient.invalidateQueries({ queryKey: ['budgets', projectId] });
      setShowNewItemForm(false);
      setNewItem({
        code: '',
        name: '',
        description: '',
        quantity: 0,
        unit: 'm2',
        unit_price: 0,
        category: 'general'
      });
    }
  });

  // Mutación para eliminar partida
  const deleteItemMutation = useMutation({
    mutationFn: (itemId: number) => budgetsAPI.deleteItem(itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budget-detail', selectedBudgetId] });
      queryClient.invalidateQueries({ queryKey: ['budgets', projectId] });
    }
  });

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    addItemMutation.mutate(newItem);
  };

  const items = budgetDetail?.data?.items || [];
  const filteredItems = items.filter((item: any) =>
    item.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.code?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalBudget = items.reduce((sum: number, item: any) => sum + (item.subtotal || 0), 0);
  const iva = totalBudget * 0.16;
  const totalWithIVA = totalBudget + iva;

  if (budgetsLoading) {
    return <div className="p-6">Cargando presupuestos...</div>;
  }

  if (!budgets?.data || budgets.data.length === 0) {
    return (
      <div className="p-6 text-center">
        <p className="text-gray-500 mb-4">No hay presupuestos para este proyecto</p>
        <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
          Crear Presupuesto
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Presupuesto</h2>
          <p className="text-gray-500">
            {budgets.data.length} presupuesto(s) | {items.length} partidas
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setShowNewItemForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" />
            Nueva Partida
          </button>
          <button
            onClick={handleExport}
            disabled={exporting || !selectedBudgetId}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            {exporting ? 'Exportando...' : 'Exportar'}
          </button>
        </div>
      </div>

      {/* Resumen */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <p className="text-sm text-gray-500">Subtotal</p>
          <p className="text-2xl font-bold text-gray-900">
            ${totalBudget.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <p className="text-sm text-gray-500">IVA (16%)</p>
          <p className="text-2xl font-bold text-gray-900">
            ${iva.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <p className="text-sm text-gray-500">Total con IVA</p>
          <p className="text-2xl font-bold text-blue-600">
            ${totalWithIVA.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <p className="text-sm text-gray-500">Partidas</p>
          <p className="text-2xl font-bold text-gray-900">{items.length}</p>
        </div>
      </div>

      {/* Buscador */}
      <div className="flex items-center gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Buscar partida por código o nombre..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Formulario nueva partida */}
      {showNewItemForm && (
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h3 className="text-lg font-semibold mb-4">Nueva Partida</h3>
          <form onSubmit={handleAddItem} className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Código</label>
              <input
                type="text"
                required
                value={newItem.code}
                onChange={(e) => setNewItem({ ...newItem, code: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nombre</label>
              <input
                type="text"
                required
                value={newItem.name}
                onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
              <textarea
                value={newItem.description}
                onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                rows={2}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Cantidad</label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={newItem.quantity}
                onChange={(e) => setNewItem({ ...newItem, quantity: parseFloat(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Unidad</label>
              <select
                value={newItem.unit}
                onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              >
                <option value="m2">m²</option>
                <option value="m3">m³</option>
                <option value="ml">ml</option>
                <option value="pza">pza</option>
                <option value="lote">lote</option>
                <option value="kg">kg</option>
                <option value="ton">ton</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Precio Unitario</label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={newItem.unit_price}
                onChange={(e) => setNewItem({ ...newItem, unit_price: parseFloat(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Subtotal</label>
              <input
                type="text"
                disabled
                value={`$${(newItem.quantity * newItem.unit_price).toLocaleString('es-MX', { minimumFractionDigits: 2 })}`}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-gray-50"
              />
            </div>
            <div className="col-span-2 flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => setShowNewItemForm(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={addItemMutation.isPending}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {addItemMutation.isPending ? 'Guardando...' : 'Guardar Partida'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tabla de partidas */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Código</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Concepto</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Cantidad</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Unidad</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">P. Unitario</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Subtotal</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {detailLoading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-4 text-center text-gray-500">
                    Cargando partidas...
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-4 text-center text-gray-500">
                    No hay partidas
                  </td>
                </tr>
              ) : (
                filteredItems.map((item: any) => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{item.code}</td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">{item.name}</div>
                      {item.description && (
                        <div className="text-sm text-gray-500">{item.description}</div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 text-right">
                      {item.quantity?.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">{item.unit}</td>
                    <td className="px-6 py-4 text-sm text-gray-900 text-right">
                      ${item.unit_price?.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900 text-right">
                      ${item.subtotal?.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => {
                          if (confirm('¿Eliminar esta partida?')) {
                            deleteItemMutation.mutate(item.id);
                          }
                        }}
                        className="text-red-600 hover:text-red-900"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot className="bg-gray-50 border-t-2 border-gray-300">
              <tr>
                <td colSpan={5} className="px-6 py-4 text-right text-sm font-medium text-gray-900">
                  Subtotal:
                </td>
                <td className="px-6 py-4 text-sm font-bold text-gray-900 text-right">
                  ${totalBudget.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                </td>
                <td></td>
              </tr>
              <tr>
                <td colSpan={5} className="px-6 py-3 text-right text-sm font-medium text-gray-900">
                  IVA (16%):
                </td>
                <td className="px-6 py-3 text-sm font-bold text-gray-900 text-right">
                  ${iva.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                </td>
                <td></td>
              </tr>
              <tr>
                <td colSpan={5} className="px-6 py-4 text-right text-sm font-medium text-gray-900">
                  TOTAL:
                </td>
                <td className="px-6 py-4 text-sm font-bold text-blue-600 text-right">
                  ${totalWithIVA.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                </td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
