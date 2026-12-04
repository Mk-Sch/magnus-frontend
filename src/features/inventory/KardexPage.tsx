import { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  History,
  RefreshCw,
  Loader2,
  AlertCircle,
  ArrowRight,
  ArrowDownLeft,
  ArrowUpRight,
  RotateCcw,
  SlidersHorizontal,
  User,
  X,
} from 'lucide-react';
import { api } from '../../config/api';
import { extractApiError } from '../customers/types';
import { formatLocalDateTime } from './types';
import type { KardexMovement, MovementType, ProductOption } from './types';

const LIMIT_OPTIONS = [50, 100, 200] as const;

const MOVEMENT_BADGE_MAP: Record<
  MovementType,
  { label: string; className: string }
> = {
  INGRESO_COMPRA: {
    label: 'Ingreso por Compra',
    className: 'bg-green-50 text-green-700 border-green-200',
  },
  SALIDA_VENTA: {
    label: 'Salida por Venta',
    className: 'bg-red-50 text-red-700 border-red-200',
  },
  AJUSTE_POSITIVO: {
    label: 'Ajuste Positivo',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  AJUSTE_NEGATIVO: {
    label: 'Ajuste Negativo',
    className: 'bg-orange-50 text-orange-700 border-orange-200',
  },
  DEVOLUCION: {
    label: 'Devolución',
    className: 'bg-blue-50 text-blue-700 border-blue-200',
  },
};

export default function KardexPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialProductParam = searchParams.get('producto') ?? '';

  const [movements, setMovements] = useState<KardexMovement[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<string>(initialProductParam);
  const [movementTypeFilter, setMovementTypeFilter] = useState<MovementType | 'ALL'>('ALL');
  const [limit, setLimit] = useState<number>(50);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Cargar productos para llenar el selector de filtro
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await api.get<ProductOption[]>('/inventory/products', {
          params: { skip: 0, limit: 100 },
        });
        setProducts(res.data);
      } catch (err) {
        console.error('Error cargando productos para filtro de Kardex:', err);
      }
    };
    fetchProducts();
  }, []);

  // Cargar movimientos del Kardex
  const fetchKardex = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: Record<string, number> = { limit };
      if (selectedProductId) {
        const parsedId = Number(selectedProductId);
        if (!Number.isNaN(parsedId) && parsedId > 0) {
          params.id_producto = parsedId;
        }
      }

      const res = await api.get<KardexMovement[]>('/inventory/kardex', { params });
      setMovements(res.data);
    } catch (err) {
      setError(extractApiError(err, 'No se pudo cargar el historial de movimientos.'));
    } finally {
      setIsLoading(false);
    }
  }, [selectedProductId, limit]);

  useEffect(() => {
    fetchKardex();
  }, [fetchKardex]);

  const handleProductChange = (value: string) => {
    setSelectedProductId(value);
    if (value) {
      setSearchParams({ producto: value }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  const filteredMovements = useMemo(() => {
    if (movementTypeFilter === 'ALL') return movements;
    return movements.filter((m) => m.tipo_movimiento === movementTypeFilter);
  }, [movements, movementTypeFilter]);

  const renderMovementIcon = (type: MovementType) => {
    switch (type) {
      case 'INGRESO_COMPRA':
      case 'AJUSTE_POSITIVO':
        return <ArrowDownLeft className="h-3.5 w-3.5" />;
      case 'SALIDA_VENTA':
      case 'AJUSTE_NEGATIVO':
        return <ArrowUpRight className="h-3.5 w-3.5" />;
      case 'DEVOLUCION':
        return <RotateCcw className="h-3.5 w-3.5" />;
      default:
        return <SlidersHorizontal className="h-3.5 w-3.5" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <History className="h-6 w-6 text-[var(--color-magnus-500)]" />
            Kardex de Inventario
          </h1>
          <p className="text-sm text-gray-500">
            Trazabilidad cronológica de entradas, salidas por venta y ajustes de stock.
          </p>
        </div>

        <button
          onClick={fetchKardex}
          disabled={isLoading}
          className="flex items-center gap-2 border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          Actualizar
        </button>
      </div>

      {/* Alerta de error */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm flex items-center gap-2.5">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Barra de Filtros */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        {/* Filtro por Producto */}
        <div className="md:col-span-6">
          <label
            htmlFor="kardexProductFilter"
            className="block text-xs font-medium text-gray-500 mb-1.5"
          >
            Filtrar por Producto
          </label>
          <div className="flex gap-2">
            <select
              id="kardexProductFilter"
              value={selectedProductId}
              onChange={(e) => handleProductChange(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-gray-50 focus:bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-magnus-500)]"
            >
              <option value="">Todos los productos (Historial general)</option>
              {products.map((prod) => (
                <option key={prod.id_producto} value={prod.id_producto}>
                  {prod.nombre} ({prod.codigo_barras})
                </option>
              ))}
            </select>
            {selectedProductId && (
              <button
                type="button"
                onClick={() => handleProductChange('')}
                title="Quitar filtro de producto"
                className="px-2.5 py-2 border border-gray-200 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Filtro por Tipo de Movimiento */}
        <div className="md:col-span-4">
          <label
            htmlFor="kardexTypeFilter"
            className="block text-xs font-medium text-gray-500 mb-1.5"
          >
            Tipo de Movimiento
          </label>
          <select
            id="kardexTypeFilter"
            value={movementTypeFilter}
            onChange={(e) => setMovementTypeFilter(e.target.value as MovementType | 'ALL')}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-gray-50 focus:bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-magnus-500)]"
          >
            <option value="ALL">Todos los tipos</option>
            {(Object.keys(MOVEMENT_BADGE_MAP) as MovementType[]).map((key) => (
              <option key={key} value={key}>
                {MOVEMENT_BADGE_MAP[key].label}
              </option>
            ))}
          </select>
        </div>

        {/* Límite de registros */}
        <div className="md:col-span-2">
          <label
            htmlFor="kardexLimit"
            className="block text-xs font-medium text-gray-500 mb-1.5"
          >
            Mostrar últimos
          </label>
          <select
            id="kardexLimit"
            value={limit}
            onChange={(e) => setLimit(Number(e.target.value))}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-gray-50 focus:bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-magnus-500)]"
          >
            {LIMIT_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt} movs.
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabla de Movimientos */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-600 whitespace-nowrap">
            <thead className="bg-gray-50 border-b border-gray-100 text-gray-900">
              <tr>
                <th className="px-6 py-4 font-semibold">Fecha y Hora</th>
                <th className="px-6 py-4 font-semibold">Producto</th>
                <th className="px-6 py-4 font-semibold">Movimiento</th>
                <th className="px-6 py-4 font-semibold text-center">Cantidad</th>
                <th className="px-6 py-4 font-semibold text-center">Stock (Ant. → Nvo.)</th>
                <th className="px-6 py-4 font-semibold">Usuario</th>
                <th className="px-6 py-4 font-semibold">Observación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <Loader2 className="h-8 w-8 animate-spin text-[var(--color-magnus-500)] mx-auto" />
                    <p className="mt-2 text-gray-500">Cargando movimientos del Kardex...</p>
                  </td>
                </tr>
              ) : filteredMovements.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    No se encontraron movimientos registrados para los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                filteredMovements.map((mov) => {
                  const badge = MOVEMENT_BADGE_MAP[mov.tipo_movimiento] ?? {
                    label: mov.tipo_movimiento,
                    className: 'bg-gray-100 text-gray-700 border-gray-200',
                  };
                  const isPositive = mov.cantidad > 0;
                  const isNegative = mov.cantidad < 0;

                  return (
                    <tr
                      key={mov.id_movimiento}
                      className="hover:bg-gray-50/50 transition-colors"
                    >
                      <td className="px-6 py-4 font-mono text-xs text-gray-600">
                        {formatLocalDateTime(mov.fecha)}
                      </td>

                      <td className="px-6 py-4">
                        <p
                          className="font-medium text-gray-900 truncate max-w-[240px]"
                          title={mov.producto}
                        >
                          {mov.producto}
                        </p>
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${badge.className}`}
                        >
                          {renderMovementIcon(mov.tipo_movimiento)}
                          {badge.label}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-center">
                        <span
                          className={`font-mono font-bold text-sm ${
                            isPositive
                              ? 'text-green-600'
                              : isNegative
                                ? 'text-red-600'
                                : 'text-gray-700'
                          }`}
                        >
                          {isPositive ? `+${mov.cantidad}` : mov.cantidad}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-center">
                        <div className="inline-flex items-center gap-1.5 font-mono text-xs bg-gray-50 px-2.5 py-1 rounded-md border border-gray-100">
                          <span className="text-gray-500">{mov.stock_anterior}</span>
                          <ArrowRight className="h-3 w-3 text-gray-400" />
                          <span className="font-bold text-gray-900">{mov.stock_nuevo}</span>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-700">
                          <User className="h-3.5 w-3.5 text-gray-400" />
                          {mov.usuario}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <p
                          className="text-xs text-gray-500 truncate max-w-[260px]"
                          title={mov.observacion ?? ''}
                        >
                          {mov.observacion || (
                            <span className="italic text-gray-400">Sin observación</span>
                          )}
                        </p>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pie informativo */}
        {!isLoading && filteredMovements.length > 0 && (
          <div className="px-6 py-3.5 border-t border-gray-100 bg-gray-50 text-xs text-gray-500 flex justify-between items-center">
            <span>
              Mostrando{' '}
              <strong className="text-gray-900">{filteredMovements.length}</strong>{' '}
              movimientos (del más reciente al más antiguo).
            </span>
          </div>
        )}
      </div>
    </div>
  );
}