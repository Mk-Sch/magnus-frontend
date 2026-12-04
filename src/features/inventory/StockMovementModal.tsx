import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import {
  X,
  Loader2,
  AlertCircle,
  ArrowRight,
  PackagePlus,
} from 'lucide-react';
import { api } from '../../config/api';
import { extractApiError } from '../customers/types';
import { notifyInventoryAlertsUpdated } from './types';
import type {
  ManualStockMovementType,
  StockMovementResponse,
} from './types';

export interface StockModalProduct {
  id_producto: number;
  codigo_barras: string;
  nombre: string;
  stock_actual: number;
  stock_minimo: number;
}

interface StockMovementModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: StockModalProduct | null;
  onSuccess: (movement: StockMovementResponse) => void;
}

const MOVEMENT_OPTIONS: {
  value: ManualStockMovementType;
  label: string;
  helper: string;
  isSubtraction: boolean;
}[] = [
  {
    value: 'INGRESO_COMPRA',
    label: 'Ingreso por Compra (+)',
    helper: 'Reposición o ingreso de mercadería de proveedor',
    isSubtraction: false,
  },
  {
    value: 'AJUSTE_POSITIVO',
    label: 'Ajuste Positivo (+)',
    helper: 'Sobrante de inventario o regularización al alza',
    isSubtraction: false,
  },
  {
    value: 'AJUSTE_NEGATIVO',
    label: 'Ajuste Negativo (-)',
    helper: 'Merma, rotura, pérdida o descuento manual',
    isSubtraction: true,
  },
  {
    value: 'DEVOLUCION',
    label: 'Devolución (+)',
    helper: 'Reingreso al almacén por devolución de cliente',
    isSubtraction: false,
  },
];

export default function StockMovementModal({
  isOpen,
  onClose,
  product,
  onSuccess,
}: StockMovementModalProps) {
  const [tipoMovimiento, setTipoMovimiento] =
    useState<ManualStockMovementType>('INGRESO_COMPRA');
  const [cantidad, setCantidad] = useState<string>('');
  const [observacion, setObservacion] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setTipoMovimiento('INGRESO_COMPRA');
    setCantidad('');
    setObservacion('');
    setError(null);
  }, [isOpen, product?.id_producto]);

  if (!isOpen || !product) return null;

  const selectedOption = MOVEMENT_OPTIONS.find((opt) => opt.value === tipoMovimiento)!;
  const parsedQty = Number.parseInt(cantidad, 10);
  const hasValidQty = !Number.isNaN(parsedQty) && parsedQty > 0;
  const projectedStock = hasValidQty
    ? selectedOption.isSubtraction
      ? product.stock_actual - parsedQty
      : product.stock_actual + parsedQty
    : product.stock_actual;
  const exceedsStock = selectedOption.isSubtraction && hasValidQty && projectedStock < 0;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!hasValidQty || !Number.isInteger(Number(cantidad))) {
      setError('Ingresa una cantidad entera positiva mayor a 0.');
      return;
    }

    if (exceedsStock) {
      setError(
        `Stock insuficiente para realizar el ajuste. Stock actual: ${product.stock_actual}.`
      );
      return;
    }

    const trimmedObs = observacion.trim();
    if (trimmedObs.length < 3 || trimmedObs.length > 255) {
      setError('La observación es obligatoria y debe tener entre 3 y 255 caracteres.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.post<StockMovementResponse>(
        `/inventory/products/${product.id_producto}/stock`,
        {
          tipo_movimiento: tipoMovimiento,
          cantidad: parsedQty,
          observacion: trimmedObs,
        }
      );

      notifyInventoryAlertsUpdated();
      onSuccess(res.data);
      onClose();
    } catch (err) {
      setError(extractApiError(err, 'No se pudo registrar el movimiento de stock.'));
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

      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg relative z-10 flex flex-col max-h-[90vh]">
        {/* Cabecera */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-[var(--color-magnus-50)] text-[var(--color-magnus-600)]">
              <PackagePlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                Ingresar / Ajustar Stock
              </h2>
              <p className="text-xs text-gray-500">
                El movimiento quedará registrado automáticamente en el Kardex.
              </p>
            </div>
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
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Resumen del producto y vista previa del stock */}
          <div className="p-4 rounded-xl bg-gray-50 border border-gray-200/80 space-y-3">
            <div>
              <p className="text-sm font-bold text-gray-900">{product.nombre}</p>
              <p className="text-xs font-mono text-gray-500">{product.codigo_barras}</p>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-gray-200/70 text-xs">
              <span className="text-gray-500">
                Stock mínimo: <strong className="text-gray-700">{product.stock_minimo}</strong>
              </span>
              <div className="flex items-center gap-2 font-mono">
                <span className="px-2 py-0.5 rounded bg-white border border-gray-200 text-gray-700 font-semibold">
                  Actual: {product.stock_actual}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-gray-400" />
                <span
                  className={`px-2 py-0.5 rounded border font-bold ${
                    exceedsStock
                      ? 'bg-red-50 border-red-200 text-red-700'
                      : hasValidQty
                        ? selectedOption.isSubtraction
                          ? 'bg-orange-50 border-orange-200 text-orange-700'
                          : 'bg-green-50 border-green-200 text-green-700'
                        : 'bg-white border-gray-200 text-gray-500'
                  }`}
                >
                  Nuevo: {projectedStock}
                </span>
              </div>
            </div>
          </div>

          {error && (
            <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg text-sm border border-red-200 flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form id="stockMovementForm" onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tipo de Movimiento *
              </label>
              <select
                value={tipoMovimiento}
                onChange={(e) =>
                  setTipoMovimiento(e.target.value as ManualStockMovementType)
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--color-magnus-500)] outline-none bg-white text-sm"
              >
                {MOVEMENT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-500 mt-1">{selectedOption.helper}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Cantidad (unidades) *
              </label>
              <input
                required
                type="number"
                min={1}
                step={1}
                value={cantidad}
                onChange={(e) => setCantidad(e.target.value)}
                placeholder="Ej. 10"
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 outline-none font-mono ${
                  exceedsStock
                    ? 'border-red-300 focus:ring-red-500'
                    : 'border-gray-300 focus:ring-[var(--color-magnus-500)]'
                }`}
              />
              {exceedsStock && (
                <p className="text-xs text-red-600 mt-1">
                  La cantidad supera el stock disponible ({product.stock_actual} uds.).
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Observación / Sustento *
              </label>
              <textarea
                required
                minLength={3}
                maxLength={255}
                rows={3}
                value={observacion}
                onChange={(e) => setObservacion(e.target.value)}
                placeholder="Ej. Reposición Factura F001-889, merma por daño en almacén..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--color-magnus-500)] outline-none resize-none text-sm"
              />
              <p className="text-[11px] text-gray-400 text-right mt-1">
                {observacion.trim().length}/255 caracteres (mín. 3)
              </p>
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
            form="stockMovementForm"
            disabled={isSubmitting || exceedsStock}
            className="flex items-center gap-2 px-4 py-2 bg-[var(--color-magnus-600)] text-white rounded-lg hover:bg-[var(--color-magnus-900)] text-sm font-medium transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Registrando...
              </>
            ) : (
              'Registrar Movimiento'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}