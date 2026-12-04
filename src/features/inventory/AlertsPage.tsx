import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  AlertOctagon,
  CheckCircle2,
  RefreshCw,
  Search,
  History,
  Loader2,
  AlertCircle,
  PackageX,
} from 'lucide-react';
import { api } from '../../config/api';
import { extractApiError } from '../customers/types';
import type { StockAlert, AlertLevel } from './types';

export default function AlertsPage() {
  const navigate = useNavigate();

  const [alerts, setAlerts] = useState<StockAlert[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [levelFilter, setLevelFilter] = useState<AlertLevel | 'ALL'>('ALL');

  const fetchAlerts = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await api.get<StockAlert[]>('/inventory/alerts');
      setAlerts(res.data);
    } catch (err) {
      setError(extractApiError(err, 'No se pudieron cargar las alertas de inventario.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  const summary = useMemo(() => {
    const criticos = alerts.filter((a) => a.nivel_alerta === 'CRITICO').length;
    const advertencias = alerts.filter((a) => a.nivel_alerta === 'ADVERTENCIA').length;
    const totalDeficit = alerts.reduce((sum, a) => sum + Number(a.deficit_stock), 0);
    return { total: alerts.length, criticos, advertencias, totalDeficit };
  }, [alerts]);

  const filteredAlerts = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return alerts.filter((alert) => {
      const matchesLevel = levelFilter === 'ALL' || alert.nivel_alerta === levelFilter;
      const matchesText =
        !term ||
        alert.producto.toLowerCase().includes(term) ||
        alert.codigo_barras.toLowerCase().includes(term) ||
        alert.categoria.toLowerCase().includes(term);
      return matchesLevel && matchesText;
    });
  }, [alerts, levelFilter, searchTerm]);

  return (
    <div className="space-y-6">
      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <AlertTriangle className="h-6 w-6 text-amber-500" />
            Alertas de Stock Mínimo
          </h1>
          <p className="text-sm text-gray-500">
            Productos activos ordenados de mayor a menor déficit para priorizar reposiciones.
          </p>
        </div>

        <button
          onClick={fetchAlerts}
          disabled={isLoading}
          className="flex items-center gap-2 border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          Actualizar
        </button>
      </div>

      {/* Error de API */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm flex items-center gap-2.5">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Resumen de Alertas */}
      {!isLoading && !error && alerts.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl p-4 border border-red-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                Crítico (Agotados)
              </p>
              <p className="text-2xl font-bold text-red-600 mt-1">{summary.criticos}</p>
            </div>
            <div className="p-2.5 bg-red-50 text-red-600 rounded-lg">
              <AlertOctagon className="h-5 w-5" />
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 border border-amber-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                Advertencia (Stock Bajo)
              </p>
              <p className="text-2xl font-bold text-amber-600 mt-1">{summary.advertencias}</p>
            </div>
            <div className="p-2.5 bg-amber-50 text-amber-600 rounded-lg">
              <AlertTriangle className="h-5 w-5" />
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                Unidades por Reponer
              </p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{summary.totalDeficit}</p>
            </div>
            <div className="p-2.5 bg-[var(--color-magnus-50)] text-[var(--color-magnus-600)] rounded-lg">
              <PackageX className="h-5 w-5" />
            </div>
          </div>
        </div>
      )}

      {/* Contenido Principal */}
      {isLoading ? (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm py-16 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-[var(--color-magnus-500)] mx-auto" />
          <p className="mt-2 text-sm text-gray-500">Verificando niveles de stock...</p>
        </div>
      ) : !error && alerts.length === 0 ? (
        /* Estado vacío positivo */
        <div className="bg-white rounded-2xl border border-green-100 shadow-sm p-12 text-center space-y-3">
          <div className="w-14 h-14 rounded-full bg-green-50 text-green-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h2 className="text-lg font-bold text-gray-900">
            Todo el inventario se encuentra en niveles óptimos
          </h2>
          <p className="text-sm text-gray-500 max-w-md mx-auto">
            Ningún producto activo está agotado ni por debajo de su stock mínimo configurado.
          </p>
        </div>
      ) : !error ? (
        <>
          {/* Barra de Filtros */}
          <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col sm:flex-row justify-between gap-4">
            <div className="relative w-full sm:max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Filtrar por producto, código o categoría..."
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-magnus-500)] focus:bg-white transition-all"
              />
            </div>

            <div className="flex items-center gap-1.5 bg-gray-100 p-1 rounded-lg self-start sm:self-auto">
              {(
                [
                  { id: 'ALL', label: `Todas (${summary.total})` },
                  { id: 'CRITICO', label: `Crítico (${summary.criticos})` },
                  { id: 'ADVERTENCIA', label: `Advertencia (${summary.advertencias})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLevelFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                    levelFilter === tab.id
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Tabla de Alertas */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-600 whitespace-nowrap">
                <thead className="bg-gray-50 border-b border-gray-100 text-gray-900">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Nivel</th>
                    <th className="px-6 py-4 font-semibold">Producto</th>
                    <th className="px-6 py-4 font-semibold">Categoría</th>
                    <th className="px-6 py-4 font-semibold text-center">Stock Actual</th>
                    <th className="px-6 py-4 font-semibold text-center">Stock Mínimo</th>
                    <th className="px-6 py-4 font-semibold text-center">Déficit</th>
                    <th className="px-6 py-4 font-semibold text-center">Kardex</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredAlerts.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-10 text-center text-gray-500">
                        No hay alertas que coincidan con el filtro aplicado.
                      </td>
                    </tr>
                  ) : (
                    filteredAlerts.map((alert) => {
                      const isCritical = alert.nivel_alerta === 'CRITICO';
                      return (
                        <tr
                          key={alert.id_producto}
                          className="hover:bg-gray-50/50 transition-colors"
                        >
                          <td className="px-6 py-4">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${
                                isCritical
                                  ? 'bg-red-50 text-red-700 border-red-200'
                                  : 'bg-amber-50 text-amber-700 border-amber-200'
                              }`}
                            >
                              {isCritical ? (
                                <AlertOctagon className="h-3.5 w-3.5" />
                              ) : (
                                <AlertTriangle className="h-3.5 w-3.5" />
                              )}
                              {alert.nivel_alerta}
                            </span>
                          </td>

                          <td className="px-6 py-4">
                            <p
                              className="font-medium text-gray-900 truncate max-w-xs"
                              title={alert.producto}
                            >
                              {alert.producto}
                            </p>
                            <p className="text-xs font-mono text-gray-400">
                              {alert.codigo_barras}
                            </p>
                          </td>

                          <td className="px-6 py-4">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                              {alert.categoria}
                            </span>
                          </td>

                          <td className="px-6 py-4 text-center">
                            <span
                              className={`font-bold ${
                                isCritical ? 'text-red-600' : 'text-amber-600'
                              }`}
                            >
                              {alert.stock_actual}
                            </span>
                          </td>

                          <td className="px-6 py-4 text-center font-medium text-gray-700">
                            {alert.stock_minimo}
                          </td>

                          <td className="px-6 py-4 text-center">
                            <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-red-50 text-red-700">
                              -{alert.deficit_stock} uds.
                            </span>
                          </td>

                          <td className="px-6 py-4 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                navigate(`/dashboard/kardex?producto=${alert.id_producto}`)
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[var(--color-magnus-600)] bg-[var(--color-magnus-50)] hover:bg-[var(--color-magnus-600)] hover:text-white transition-colors"
                              title="Ver historial de movimientos de este producto"
                            >
                              <History className="h-3.5 w-3.5" />
                              Ver historial
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}