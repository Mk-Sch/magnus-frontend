import { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Plus,
  AlertTriangle,
  Edit,
  Ban,
  RotateCcw,
  PackagePlus,
  Loader2,
  AlertCircle,
  CheckCircle2,
  X,
} from 'lucide-react';
import { api } from '../../config/api';
import { useAuthStore } from '../../store/authStore';
import { getUserRoleFromToken } from '../../utils/jwt';
import { extractApiError } from '../customers/types';
import {
  canAccessInventoryModules,
  notifyInventoryAlertsUpdated,
} from './types';
import type {
  Product,
  CategoryOption,
  StockMovementResponse,
} from './types';
import ProductFormModal from './ProductFormModal';
import StockMovementModal from './StockMovementModal';

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;

export default function InventoryPage() {
  const token = useAuthStore((state) => state.token);
  const canManageInventory = canAccessInventoryModules(getUserRoleFromToken(token));

  // Listado, búsqueda y paginación
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [includeInactive, setIncludeInactive] = useState(false);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState<number>(10);
  const [isLoading, setIsLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  // Modales
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [stockModalProduct, setStockModalProduct] = useState<Product | null>(null);
  const [statusTargetProduct, setStatusTargetProduct] = useState<Product | null>(null);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);

  // Feedback de acciones
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // 1. Cargar categorías activas una vez para el modal de productos
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await api.get<CategoryOption[]>('/inventory/categories');
        setCategories(res.data);
      } catch (err) {
        console.error('Error cargando categorías:', err);
      }
    };
    fetchCategories();
  }, []);

  // 2. Debounce para búsqueda (el backend exige mín. 2 caracteres para search)
  useEffect(() => {
    const trimmed = searchTerm.trim();
    if (trimmed.length === 1) return;

    const timer = setTimeout(() => {
      setDebouncedSearch(trimmed);
      setPage(0);
    }, 400);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // 3. Cargar productos desde el backend
  const fetchProducts = useCallback(async () => {
    setIsLoading(true);
    setListError(null);
    try {
      const params: Record<string, string | number | boolean> = {
        skip: page * pageSize,
        limit: pageSize,
      };

      if (debouncedSearch.length >= 2) {
        params.search = debouncedSearch;
      }

      if (canManageInventory && includeInactive) {
        params.include_inactive = true;
      }

      const res = await api.get<Product[]>('/inventory/products', { params });
      setProducts(res.data);
    } catch (err) {
      setListError(extractApiError(err, 'No se pudo cargar el inventario.'));
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch, includeInactive, canManageInventory, page, pageSize]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleToggleIncludeInactive = (checked: boolean) => {
    setIncludeInactive(checked);
    setPage(0);
  };

  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setPage(0);
  };

  const openCreateModal = () => {
    setEditingProduct(null);
    setIsProductModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setIsProductModalOpen(true);
  };

  const handleProductSaved = (savedProduct: Product, wasEdit: boolean) => {
    setFeedback({
      type: 'success',
      message: wasEdit
        ? `Producto "${savedProduct.nombre}" actualizado correctamente.`
        : `Producto "${savedProduct.nombre}" registrado en el inventario.`,
    });
    notifyInventoryAlertsUpdated();
    fetchProducts();
  };

  const handleStockMoved = (movement: StockMovementResponse) => {
    // Actualización inmediata en la fila de la tabla
    setProducts((prev) =>
      prev.map((item) =>
        item.id_producto === movement.id_producto
          ? { ...item, stock_actual: movement.stock_nuevo }
          : item
      )
    );
    setFeedback({
      type: 'success',
      message: `${movement.mensaje}: "${movement.producto}" (${movement.stock_anterior} → ${movement.stock_nuevo} uds.).`,
    });
  };

  const handleConfirmToggleStatus = async () => {
    if (!statusTargetProduct) return;
    setIsTogglingStatus(true);

    const action = statusTargetProduct.estado ? 'disable' : 'enable';

    try {
      const res = await api.patch<Product>(
        `/inventory/products/${statusTargetProduct.id_producto}/${action}`
      );
      setFeedback({
        type: 'success',
        message:
          action === 'disable'
            ? `Producto "${res.data.nombre}" deshabilitado.`
            : `Producto "${res.data.nombre}" reactivado.`,
      });
      setStatusTargetProduct(null);
      notifyInventoryAlertsUpdated();
      fetchProducts();
    } catch (err) {
      setStatusTargetProduct(null);
      setFeedback({
        type: 'error',
        message: extractApiError(err, 'No se pudo cambiar el estado del producto.'),
      });
    } finally {
      setIsTogglingStatus(false);
    }
  };

  const rangeStart = page * pageSize + 1;
  const rangeEnd = page * pageSize + products.length;
  const colSpan = canManageInventory ? 7 : 6;

  return (
    <div className="space-y-6 relative">
      {/* --- CABECERA --- */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Inventario</h1>
          <p className="text-sm text-gray-500">
            Gestiona el catálogo de productos, precios y movimientos de stock.
          </p>
        </div>

        {canManageInventory && (
          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 bg-[var(--color-magnus-600)] hover:bg-[var(--color-magnus-900)] text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[var(--color-magnus-500)]"
          >
            <Plus className="h-4 w-4" />
            Nuevo Producto
          </button>
        )}
      </div>

      {/* --- FEEDBACK DE ACCIONES --- */}
      {feedback && (
        <div
          className={`px-4 py-3 rounded-xl border text-sm flex items-center justify-between gap-3 ${
            feedback.type === 'success'
              ? 'bg-green-50 border-green-200 text-green-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-5 w-5 shrink-0" />
            ) : (
              <AlertCircle className="h-5 w-5 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-1 rounded-md hover:bg-black/5 transition-colors"
            aria-label="Cerrar mensaje"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* --- ERROR DE CARGA --- */}
      {listError && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm flex items-center gap-2.5">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{listError}</span>
        </div>
      )}

      {/* --- CONTROLES (Buscador, Switch Inactivos y Tamaño de Página) --- */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div className="w-full lg:max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por nombre o código de barras..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-magnus-500)] focus:bg-white transition-all"
            />
          </div>
          {searchTerm.trim().length === 1 && (
            <p className="text-xs text-amber-600 mt-1.5">
              Escribe al menos 2 caracteres para buscar.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {canManageInventory && (
            <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeInactive}
                onChange={(e) => handleToggleIncludeInactive(e.target.checked)}
                className="sr-only peer"
              />
              <div className="relative w-10 h-5 bg-gray-200 rounded-full peer peer-checked:bg-[var(--color-magnus-600)] transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-5" />
              <span className="text-sm text-gray-600 font-medium">
                Mostrar deshabilitados
              </span>
            </label>
          )}

          <div className="flex items-center gap-2">
            <label
              htmlFor="inventoryPageSize"
              className="text-sm text-gray-500 whitespace-nowrap"
            >
              Mostrar:
            </label>
            <select
              id="inventoryPageSize"
              value={pageSize}
              onChange={(e) => handlePageSizeChange(Number(e.target.value))}
              className="border border-gray-200 bg-white text-gray-700 px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-magnus-500)]"
            >
              {PAGE_SIZE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt} por página
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* --- TABLA PRINCIPAL --- */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-600 whitespace-nowrap">
            <thead className="bg-gray-50 border-b border-gray-100 text-gray-900">
              <tr>
                <th className="px-6 py-4 font-semibold">Producto</th>
                <th className="px-6 py-4 font-semibold">Código</th>
                <th className="px-6 py-4 font-semibold">Categoría</th>
                <th className="px-6 py-4 font-semibold text-right">Precio Venta</th>
                <th className="px-6 py-4 font-semibold text-center">Stock</th>
                <th className="px-6 py-4 font-semibold text-center">Estado</th>
                {canManageInventory && (
                  <th className="px-6 py-4 font-semibold text-center">Acciones</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr>
                  <td colSpan={colSpan} className="px-6 py-12 text-center">
                    <Loader2 className="h-8 w-8 animate-spin text-[var(--color-magnus-500)] mx-auto" />
                    <p className="mt-2 text-gray-500">Cargando inventario...</p>
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={colSpan} className="px-6 py-12 text-center text-gray-500">
                    {page > 0 ? (
                      <div className="space-y-2">
                        <p>No hay más productos en esta página.</p>
                        <button
                          type="button"
                          onClick={() => setPage((p) => Math.max(0, p - 1))}
                          className="text-sm font-medium text-[var(--color-magnus-600)] hover:underline"
                        >
                          Volver a la página anterior
                        </button>
                      </div>
                    ) : (
                      'No se encontraron productos en el inventario.'
                    )}
                  </td>
                </tr>
              ) : (
                products.map((product) => {
                  const isCriticalStock = product.stock_actual === 0;
                  const isLowStock =
                    product.stock_actual > 0 && product.stock_actual <= product.stock_minimo;

                  return (
                    <tr
                      key={product.id_producto}
                      className={`transition-colors ${
                        product.estado
                          ? 'hover:bg-gray-50/50'
                          : 'bg-gray-50/80 text-gray-400'
                      }`}
                    >
                      <td className="px-6 py-4">
                        <p
                          className={`font-medium truncate max-w-[250px] ${
                            product.estado ? 'text-gray-900' : 'text-gray-500 line-through'
                          }`}
                          title={product.nombre}
                        >
                          {product.nombre}
                        </p>
                      </td>
                      <td className="px-6 py-4 font-mono text-xs text-gray-500">
                        {product.codigo_barras}
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                          {product.nombre_categoria}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right font-medium text-gray-900">
                        S/. {Number(product.precio_venta).toFixed(2)}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex flex-col items-center">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold ${
                              !product.estado
                                ? 'bg-gray-100 text-gray-500 border border-gray-200'
                                : isCriticalStock
                                  ? 'bg-red-50 text-red-700 border border-red-200'
                                  : isLowStock
                                    ? 'bg-orange-50 text-orange-700 border border-orange-200'
                                    : 'bg-green-50 text-green-700 border border-green-200'
                            }`}
                          >
                            {product.estado && (isCriticalStock || isLowStock) && (
                              <AlertTriangle className="h-3 w-3" />
                            )}
                            {product.stock_actual}
                          </span>
                          <span className="text-[10px] text-gray-400 mt-1">
                            Min: {product.stock_minimo}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                            product.estado
                              ? 'bg-green-50 text-green-700 border-green-200'
                              : 'bg-red-50 text-red-700 border-red-200'
                          }`}
                        >
                          {product.estado ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>

                      {canManageInventory && (
                        <td className="px-6 py-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            {/* Ingresar / Ajustar Stock (solo activos) */}
                            <button
                              type="button"
                              onClick={() => setStockModalProduct(product)}
                              disabled={!product.estado}
                              className="p-1.5 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-md transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                              title={
                                product.estado
                                  ? 'Ingresar / Ajustar Stock'
                                  : 'Reactiva el producto para mover stock'
                              }
                            >
                              <PackagePlus className="h-4 w-4" />
                            </button>

                            {/* Editar datos maestros */}
                            <button
                              type="button"
                              onClick={() => openEditModal(product)}
                              className="p-1.5 text-gray-400 hover:text-[var(--color-magnus-600)] hover:bg-[var(--color-magnus-50)] rounded-md transition-colors"
                              title="Editar producto"
                            >
                              <Edit className="h-4 w-4" />
                            </button>

                            {/* Deshabilitar o Reactivar */}
                            {product.estado ? (
                              <button
                                type="button"
                                onClick={() => setStatusTargetProduct(product)}
                                className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                                title="Deshabilitar producto"
                              >
                                <Ban className="h-4 w-4" />
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setStatusTargetProduct(product)}
                                className="p-1.5 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-md transition-colors"
                                title="Reactivar producto"
                              >
                                <RotateCcw className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* --- BARRA DE PAGINACIÓN --- */}
        <div className="px-6 py-4 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-3 bg-gray-50">
          <p className="text-sm text-gray-500">
            Página <span className="font-medium text-gray-900">{page + 1}</span>
            {products.length > 0 && (
              <>
                {' · '}Mostrando del{' '}
                <span className="font-medium text-gray-900">{rangeStart}</span> al{' '}
                <span className="font-medium text-gray-900">{rangeEnd}</span>
              </>
            )}
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0 || isLoading}
              className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm text-gray-600 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Anterior
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => p + 1)}
              disabled={products.length < pageSize || isLoading}
              className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm text-gray-600 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Siguiente
            </button>
          </div>
        </div>
      </div>

      {/* --- MODAL CREAR / EDITAR PRODUCTO --- */}
      <ProductFormModal
        isOpen={isProductModalOpen}
        onClose={() => setIsProductModalOpen(false)}
        categories={categories}
        productToEdit={editingProduct}
        onSuccess={handleProductSaved}
      />

      {/* --- MODAL INGRESAR / AJUSTAR STOCK --- */}
      <StockMovementModal
        isOpen={Boolean(stockModalProduct)}
        onClose={() => setStockModalProduct(null)}
        product={stockModalProduct}
        onSuccess={handleStockMoved}
      />

      {/* --- MODAL CONFIRMACIÓN DESHABILITAR / REACTIVAR --- */}
      {statusTargetProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm"
            onClick={() => !isTogglingStatus && setStatusTargetProduct(null)}
          />
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md relative z-10 p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div
                className={`p-2.5 rounded-full shrink-0 ${
                  statusTargetProduct.estado
                    ? 'bg-red-50 text-red-600'
                    : 'bg-green-50 text-green-600'
                }`}
              >
                {statusTargetProduct.estado ? (
                  <Ban className="h-5 w-5" />
                ) : (
                  <RotateCcw className="h-5 w-5" />
                )}
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  {statusTargetProduct.estado
                    ? 'Deshabilitar Producto'
                    : 'Reactivar Producto'}
                </h3>
                <p className="text-sm text-gray-600 mt-1">
                  {statusTargetProduct.estado ? (
                    <>
                      ¿Deseas deshabilitar{' '}
                      <span className="font-semibold text-gray-900">
                        {statusTargetProduct.nombre}
                      </span>
                      ? Dejará de aparecer en el Punto de Venta, pero conservará su historial
                      de ventas y Kardex.
                    </>
                  ) : (
                    <>
                      ¿Deseas reactivar{' '}
                      <span className="font-semibold text-gray-900">
                        {statusTargetProduct.nombre}
                      </span>
                      ? Volverá a estar disponible en el catálogo y el Punto de Venta.
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStatusTargetProduct(null)}
                disabled={isTogglingStatus}
                className="px-4 py-2 border border-gray-300 text-gray-700 bg-white rounded-lg hover:bg-gray-50 text-sm font-medium"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmToggleStatus}
                disabled={isTogglingStatus}
                className={`flex items-center gap-2 px-4 py-2 text-white rounded-lg text-sm font-medium disabled:opacity-70 ${
                  statusTargetProduct.estado
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-green-600 hover:bg-green-700'
                }`}
              >
                {isTogglingStatus ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Procesando...
                  </>
                ) : statusTargetProduct.estado ? (
                  'Sí, deshabilitar'
                ) : (
                  'Sí, reactivar'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}