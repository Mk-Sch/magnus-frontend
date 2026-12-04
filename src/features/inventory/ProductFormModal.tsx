import { useState, useEffect } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { X, Loader2, AlertCircle, Lock } from 'lucide-react';
import { api } from '../../config/api';
import { extractApiError } from '../customers/types';
import type { Product, CategoryOption } from './types';

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: CategoryOption[];
  productToEdit?: Product | null;
  onSuccess: (product: Product, wasEdit: boolean) => void;
}

interface ProductFormState {
  codigo_barras: string;
  nombre: string;
  id_categoria: string;
  precio_venta: string;
  precio_compra: string;
  stock_actual: string;
  stock_minimo: string;
}

const INITIAL_FORM: ProductFormState = {
  codigo_barras: '',
  nombre: '',
  id_categoria: '',
  precio_venta: '',
  precio_compra: '',
  stock_actual: '',
  stock_minimo: '',
};

export default function ProductFormModal({
  isOpen,
  onClose,
  categories,
  productToEdit = null,
  onSuccess,
}: ProductFormModalProps) {
  const [formData, setFormData] = useState<ProductFormState>(INITIAL_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEditing = Boolean(productToEdit);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);

    if (productToEdit) {
      setFormData({
        codigo_barras: productToEdit.codigo_barras,
        nombre: productToEdit.nombre,
        id_categoria: String(productToEdit.id_categoria),
        precio_venta: String(Number(productToEdit.precio_venta)),
        precio_compra: String(Number(productToEdit.precio_compra)),
        stock_actual: String(productToEdit.stock_actual),
        stock_minimo: String(productToEdit.stock_minimo),
      });
    } else {
      setFormData(INITIAL_FORM);
    }
  }, [isOpen, productToEdit]);

  if (!isOpen) return null;

  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const validateForm = (): string | null => {
    const barcode = formData.codigo_barras.trim();
    const name = formData.nombre.trim();
    const categoryId = Number(formData.id_categoria);
    const salePrice = Number(formData.precio_venta);
    const costPrice = Number(formData.precio_compra);
    const minStock = Number(formData.stock_minimo);

    if (barcode.length < 3 || barcode.length > 50) {
      return 'El código de barras debe tener entre 3 y 50 caracteres.';
    }
    if (name.length < 2 || name.length > 150) {
      return 'El nombre del producto debe tener entre 2 y 150 caracteres.';
    }
    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      return 'Selecciona una categoría válida.';
    }
    if (Number.isNaN(salePrice) || salePrice <= 0) {
      return 'El precio de venta debe ser mayor a 0.';
    }
    if (Number.isNaN(costPrice) || costPrice < 0) {
      return 'El precio de compra no puede ser negativo.';
    }
    if (!Number.isInteger(minStock) || minStock < 0) {
      return 'El stock mínimo debe ser un número entero mayor o igual a 0.';
    }

    if (!isEditing) {
      const initialStock = Number(formData.stock_actual);
      if (!Number.isInteger(initialStock) || initialStock < 0) {
        return 'El stock inicial debe ser un número entero mayor o igual a 0.';
      }
    }

    return null;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      let savedProduct: Product;

      if (isEditing && productToEdit) {
        // PUT: solo datos maestros, sin stock_actual
        const payload = {
          codigo_barras: formData.codigo_barras.trim(),
          nombre: formData.nombre.trim(),
          id_categoria: Number(formData.id_categoria),
          precio_venta: Number(formData.precio_venta),
          precio_compra: Number(formData.precio_compra),
          stock_minimo: Number(formData.stock_minimo),
        };

        const res = await api.put<Product>(
          `/inventory/products/${productToEdit.id_producto}`,
          payload
        );
        savedProduct = res.data;
      } else {
        // POST: incluye stock_actual inicial
        const payload = {
          codigo_barras: formData.codigo_barras.trim(),
          nombre: formData.nombre.trim(),
          id_categoria: Number(formData.id_categoria),
          precio_venta: Number(formData.precio_venta),
          precio_compra: Number(formData.precio_compra),
          stock_actual: Number(formData.stock_actual),
          stock_minimo: Number(formData.stock_minimo),
        };

        const res = await api.post<Product>('/inventory/products', payload);
        savedProduct = res.data;
      }

      onSuccess(savedProduct, isEditing);
      onClose();
    } catch (err) {
      setError(extractApiError(err, 'Error al guardar el producto.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm"
        onClick={() => !isSubmitting && onClose()}
      />

      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl relative z-10 flex flex-col max-h-[90vh]">
        {/* Cabecera */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              {isEditing ? 'Editar Producto' : 'Agregar Nuevo Producto'}
            </h2>
            {isEditing && (
              <p className="text-xs text-gray-500 mt-0.5">
                Edita los datos maestros del catálogo. El stock se gestiona desde Movimientos de Stock.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-md hover:bg-gray-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Cuerpo */}
        <div className="p-6 overflow-y-auto">
          {error && (
            <div className="mb-5 bg-red-50 text-red-700 px-4 py-3 rounded-lg text-sm border border-red-200 flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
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
                  minLength={2}
                  maxLength={150}
                  name="nombre"
                  value={formData.nombre}
                  onChange={handleInputChange}
                  placeholder="Ej. Monitor Samsung 24 pulgadas..."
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
                  minLength={3}
                  maxLength={50}
                  name="codigo_barras"
                  value={formData.codigo_barras}
                  onChange={handleInputChange}
                  placeholder="775000..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--color-magnus-500)] outline-none font-mono"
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
                  min="0.01"
                  name="precio_venta"
                  value={formData.precio_venta}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--color-magnus-500)] outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {isEditing ? 'Stock Actual (solo lectura)' : 'Stock Inicial *'}
                </label>
                <div className="relative">
                  <input
                    required={!isEditing}
                    disabled={isEditing}
                    type="number"
                    min="0"
                    step="1"
                    name="stock_actual"
                    value={formData.stock_actual}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--color-magnus-500)] outline-none disabled:bg-gray-100 disabled:text-gray-500 disabled:cursor-not-allowed"
                  />
                  {isEditing && (
                    <Lock className="h-4 w-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2" />
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Stock Mínimo (Alerta) *
                </label>
                <input
                  required
                  type="number"
                  min="0"
                  step="1"
                  name="stock_minimo"
                  value={formData.stock_minimo}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--color-magnus-500)] outline-none"
                />
              </div>
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-100 bg-gray-50 flex justify-end gap-3 rounded-b-2xl">
          <button
            type="button"
            onClick={onClose}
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
            ) : isEditing ? (
              'Guardar Cambios'
            ) : (
              'Guardar Producto'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}