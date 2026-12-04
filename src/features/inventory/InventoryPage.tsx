import { useState, useEffect, useCallback } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import {
  Search,
  Plus,
  AlertTriangle,
  Edit,
  Trash2,
  X,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { api } from '../../config/api';
import { extractApiError } from '../customers/types';

// Rango permitido por el backend: máx. 100
const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;

// --- INTERFACES BASADAS EN EL BACKEND ---
interface Product {
  id_producto: number;
  codigo_barras: string;
  nombre: string;
  id_categoria: number;
  nombre_categoria: string;
  precio_venta: number;
  precio_compra: number;
  stock_actual: number;
  stock_minimo: number;
  estado: boolean;
}

interface Category {
  id_categoria: number;
  nombre: string;
  estado: boolean;
}

const INITIAL_FORM = {
  codigo_barras: '',
  nombre: '',
  id_categoria: '',
  precio_venta: '',
  precio_compra: '',
  stock_actual: '',
  stock_minimo: '',
};

export default function InventoryPage() {
  // Estados de la Tabla y Paginación
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState<number>(10);
  const [isLoading, setIsLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  // Estados del Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formData, setFormData] = useState(INITIAL_FORM);

  // 1. Cargar categorías una sola vez al montar el componente
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await api.get<Category[]>('/inventory/categories');
        setCategories(res.data);
      } catch (err) {
        console.error('Error cargando categorías:', err);
      }
    };
    fetchCategories();
  }, []);

  // 2. Debounce solo para el texto de búsqueda (reinicia a página 1)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm.trim());
      setPage(0);
    }, 400);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // 3. Cargar productos paginados desde el backend
  const fetchProducts = useCallback(async () => {
    setIsLoading(true);
    setListError(null);
    try {
      const params: Record<string, string | number> = {
        skip: page * pageSize,
        limit: pageSize,
      };

      if (debouncedSearch) {
        params.search = debouncedSearch;
      }

      const res = await api.get<Product[]>('/inventory/products', { params });
      setProducts(res.data);
    } catch (err) {
      setListError(extractApiError(err, 'No se pudo cargar el inventario.'));
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch, page, pageSize]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setPage(0);
  };

  // --- MANEJO DEL FORMULARIO ---
  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFormError(null);

    try {
      const payload = {
        codigo_barras: formData.codigo_barras.trim(),
        nombre: formData.nombre.trim(),
        id_categoria: Number(formData.id_categoria),
        precio_venta: Number(formData.precio_venta),
        precio_compra: Number(formData.precio_compra),
        stock_actual: Number(formData.stock_actual),
        stock_minimo: Number(formData.stock_minimo),
      };

      await api.post('/inventory/products', payload);

      setIsModalOpen(false);
      setFormData(INITIAL_FORM);
      fetchProducts();
    } catch (err) {
      setFormError(extractApiError(err, 'Error al crear el producto.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const rangeStart = page * pageSize + 1;
  const rangeEnd = page * pageSize + products.length;

  return (
    <div className="space-y-6 relative">
      {/* --- CABECERA --- */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Inventario</h1>
          <p className="text-sm text-gray-500">
            Gestiona los productos, precios y niveles de stock.
          </p>
        </div>
        <button
          onClick={() => {
            setFormError(null);
            setIsModalOpen(true);
          }}
          className="flex items-center gap-2 bg-[var(--color-magnus-600)] hover:bg-[var(--color-magnus-900)] text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[var(--color-magnus-500)]"
        >
          <Plus className="h-4 w-4" />
          Nuevo Producto
        </button>
      </div>

      {/* --- ERROR DE CARGA --- */}
      {listError && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm flex items-center gap-2.5">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{listError}</span>
        </div>
      )}

      {/* --- CONTROLES (Buscador y Tamaño de Página) --- */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col sm:flex-row justify-between gap-4">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar por nombre o código..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-magnus-500)] focus:bg-white transition-all"
          />
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="inventoryPageSize" className="text-sm text-gray-500 whitespace-nowrap">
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
                <th className="px-6 py-4 font-semibold text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <Loader2 className="h-8 w-8 animate-spin text-[var(--color-magnus-500)] mx-auto" />
                    <p className="mt-2 text-gray-500">Cargando inventario...</p>
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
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
                      className="hover:bg-gray-50/50 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <p
                          className="font-medium text-gray-900 truncate max-w-[250px]"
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
                              isCriticalStock
                                ? 'bg-red-50 text-red-700 border border-red-200'
                                : isLowStock
                                  ? 'bg-orange-50 text-orange-700 border border-orange-200'
                                  : 'bg-green-50 text-green-700 border border-green-200'
                            }`}
                          >
                            {(isCriticalStock || isLowStock) && (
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
                          className={`inline-flex h-2 w-2 rounded-full ${
                            product.estado ? 'bg-green-500' : 'bg-red-500'
                          }`}
                          title={product.estado ? 'Activo' : 'Inactivo'}
                        />
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            className="p-1.5 text-gray-400 hover:text-[var(--color-magnus-600)] hover:bg-[var(--color-magnus-50)] rounded-md transition-colors"
                            title="Editar (pendiente de endpoint)"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                            title="Deshabilitar (pendiente de endpoint)"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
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

      {/* --- MODAL CREAR PRODUCTO --- */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm"
            onClick={() => !isSubmitting && setIsModalOpen(false)}
          />

          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl relative z-10 flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-900">Agregar Nuevo Producto</h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-md hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto">
              {formError && (
                <div className="mb-6 bg-red-50 text-red-700 px-4 py-3 rounded-lg text-sm border border-red-200">
                  {formError}
                </div>
              )}

              <form id="productForm" onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nombre del Producto *
                    </label>
                    <input
                      required
                      type="text"
                      name="nombre"
                      value={formData.nombre}
                      onChange={handleInputChange}
                      placeholder="Ej. Monitor Samsung 24..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--color-magnus-500)] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Código de Barras *
                    </label>
                    <input
                      required
                      type="text"
                      name="codigo_barras"
                      value={formData.codigo_barras}
                      onChange={handleInputChange}
                      placeholder="775000..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--color-magnus-500)] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Categoría *
                    </label>
                    <select
                      required
                      name="id_categoria"
                      value={formData.id_categoria}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--color-magnus-500)] outline-none bg-white"
                    >
                      <option value="">Selecciona una categoría</option>
                      {categories.map((cat) => (
                        <option key={cat.id_categoria} value={cat.id_categoria}>
                          {cat.nombre}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Precio Compra (S/.) *
                    </label>
                    <input
                      required
                      type="number"
                      step="0.01"
                      min="0"
                      name="precio_compra"
                      value={formData.precio_compra}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--color-magnus-500)] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Precio Venta (S/.) *
                    </label>
                    <input
                      required
                      type="number"
                      step="0.01"
                      min="0"
                      name="precio_venta"
                      value={formData.precio_venta}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--color-magnus-500)] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Stock Inicial *
                    </label>
                    <input
                      required
                      type="number"
                      min="0"
                      name="stock_actual"
                      value={formData.stock_actual}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--color-magnus-500)] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Stock Mínimo (Alerta) *
                    </label>
                    <input
                      required
                      type="number"
                      min="0"
                      name="stock_minimo"
                      value={formData.stock_minimo}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--color-magnus-500)] outline-none"
                    />
                  </div>
                </div>
              </form>
            </div>

            <div className="p-6 border-t border-gray-100 bg-gray-50 flex justify-end gap-3 rounded-b-2xl">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                disabled={isSubmitting}
                className="px-4 py-2 border border-gray-300 text-gray-700 bg-white rounded-lg hover:bg-gray-50 text-sm font-medium transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                form="productForm"
                disabled={isSubmitting}
                className="flex items-center gap-2 px-4 py-2 bg-[var(--color-magnus-600)] text-white rounded-lg hover:bg-[var(--color-magnus-900)] text-sm font-medium transition-colors disabled:opacity-70"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Guardando...
                  </>
                ) : (
                  'Guardar Producto'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}