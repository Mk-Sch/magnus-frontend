import { useState, useEffect, useMemo } from 'react';
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  CreditCard,
  Receipt,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { api } from '../../config/api';
import POSCustomerSelector from './POSCustomerSelector';
import { extractApiError } from '../customers/types';
import type { Customer } from '../customers/types';

// --- INTERFACES ---
interface Product {
  id_producto: number;
  codigo_barras: string;
  nombre: string;
  precio_venta: number;
  stock_actual: number;
  estado: boolean;
}

interface CartItem {
  product: Product;
  quantity: number;
}

const DEFAULT_CUSTOMER: Customer = {
  id_cliente: 1,
  tipo_documento: 'VARIOS',
  numero_documento: '00000000',
  nombre_razon_social: 'CLIENTE VARIOS (PÚBLICO GENERAL)',
  telefono: null,
  email: null,
  created_at: '',
  updated_at: '',
};

export default function POSPage() {
  // Estados de Productos
  const [products, setProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);

  // Estados del Carrito, Cliente y Venta
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer>(DEFAULT_CUSTOMER);
  const [tipoComprobante, setTipoComprobante] = useState<'BOLETA' | 'FACTURA'>('BOLETA');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Notificaciones de la transacción
  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // --- CARGA DE PRODUCTOS ---
  const fetchProducts = async (search = '') => {
    setIsLoadingProducts(true);
    try {
      const res = await api.get<Product[]>(
        `/inventory/products${search ? `?search=${encodeURIComponent(search)}` : ''}`
      );
      setProducts(res.data);
    } catch (error) {
      console.error('Error cargando productos para POS:', error);
    } finally {
      setIsLoadingProducts(false);
    }
  };

  // Buscador con Debounce
  useEffect(() => {
    const trimmed = searchTerm.trim();
    if (trimmed.length === 1) return;

    const delayDebounceFn = setTimeout(() => {
      fetchProducts(trimmed);
    }, 400);
    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm]);

  // --- SELECCIÓN DE CLIENTE ---
  const handleSelectCustomer = (customer: Customer) => {
    setSelectedCustomer(customer);
    // Sincronización automática de comprobante según tipo de documento
    setTipoComprobante(customer.tipo_documento === 'RUC' ? 'FACTURA' : 'BOLETA');
  };

  const handleResetCustomer = () => {
    setSelectedCustomer(DEFAULT_CUSTOMER);
    setTipoComprobante('BOLETA');
  };

  // --- LÓGICA DEL CARRITO ---
  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id_producto === product.id_producto);
      if (existing) {
        if (existing.quantity >= product.stock_actual) return prev;
        return prev.map((item) =>
          item.product.id_producto === product.id_producto
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateQuantity = (productId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id_producto === productId) {
            const newQty = item.quantity + delta;
            if (newQty <= item.product.stock_actual) {
              return { ...item, quantity: newQty };
            }
          }
          return item;
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (productId: number) => {
    setCart((prev) => prev.filter((item) => item.product.id_producto !== productId));
  };

  const clearCart = () => setCart([]);

  // --- CÁLCULOS MATEMÁTICOS ---
  const totales = useMemo(() => {
    const total = cart.reduce(
      (sum, item) => sum + Number(item.product.precio_venta) * item.quantity,
      0
    );
    const subtotal = total / 1.18;
    const igv = total - subtotal;
    return { subtotal, igv, total };
  }, [cart]);

  const showFacturaWarning =
    tipoComprobante === 'FACTURA' && selectedCustomer.tipo_documento !== 'RUC';

  // --- PROCESAR VENTA ---
  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setIsSubmitting(true);
    setNotification(null);

    try {
      const payload = {
        id_cliente: selectedCustomer.id_cliente,
        tipo_comprobante: tipoComprobante,
        serie: tipoComprobante === 'BOLETA' ? 'B001' : 'F001',
        numero: Math.floor(Math.random() * 1000000)
          .toString()
          .padStart(8, '0'),
        items: cart.map((item) => ({
          id_producto: item.product.id_producto,
          cantidad: item.quantity,
          precio_unitario: Number(item.product.precio_venta),
        })),
      };

      await api.post('/pos/sales', payload);

      setNotification({
        type: 'success',
        message: `Venta registrada para ${selectedCustomer.nombre_razon_social}`,
      });
      clearCart();
      handleResetCustomer();
      fetchProducts(searchTerm);

      setTimeout(() => setNotification(null), 4000);
    } catch (err) {
      setNotification({
        type: 'error',
        message: extractApiError(err, 'Error al procesar la venta'),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col lg:flex-row gap-6">
      {/* ========================================== */}
      {/* PANEL IZQUIERDO: CATÁLOGO DE PRODUCTOS     */}
      {/* ========================================== */}
      <div className="flex-1 flex flex-col min-h-0 bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 bg-gray-50/50 shrink-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Escanear código de barras o buscar producto..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-[var(--color-magnus-500)] shadow-sm transition-all text-lg"
              autoFocus
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {isLoadingProducts ? (
            <div className="flex justify-center items-center h-full text-gray-400">
              Cargando catálogo...
            </div>
          ) : products.length === 0 ? (
            <div className="flex justify-center items-center h-full text-gray-400">
              No se encontraron productos.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
              {products.map((product) => {
                const hasStock = product.stock_actual > 0;
                return (
                  <button
                    key={product.id_producto}
                    onClick={() => hasStock && addToCart(product)}
                    disabled={!hasStock}
                    className={`flex flex-col text-left p-4 rounded-xl border transition-all duration-200 ${
                      hasStock
                        ? 'border-gray-200 hover:border-[var(--color-magnus-500)] hover:shadow-md bg-white cursor-pointer active:scale-95'
                        : 'border-gray-100 bg-gray-50 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex-1 mb-3">
                      <p className="text-xs text-gray-400 font-mono mb-1">
                        {product.codigo_barras}
                      </p>
                      <h3 className="text-sm font-semibold text-gray-900 line-clamp-2">
                        {product.nombre}
                      </h3>
                    </div>
                    <div className="flex justify-between items-end w-full mt-auto">
                      <p className="font-bold text-[var(--color-magnus-600)]">
                        S/. {Number(product.precio_venta).toFixed(2)}
                      </p>
                      <span
                        className={`text-xs font-medium px-2 py-1 rounded-md ${
                          hasStock
                            ? 'bg-green-50 text-green-700'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {hasStock ? `${product.stock_actual} en stock` : 'Agotado'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ========================================== */}
      {/* PANEL DERECHO: TICKET / CARRITO            */}
      {/* ========================================== */}
      <div className="w-full lg:w-96 bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col shrink-0">
        {/* Cabecera del Ticket */}
        <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 rounded-t-xl shrink-0">
          <div className="flex items-center gap-2 text-gray-900 font-bold">
            <ShoppingCart className="h-5 w-5 text-[var(--color-magnus-500)]" />
            Ticket de Venta
          </div>
          {cart.length > 0 && (
            <button
              onClick={clearCart}
              className="text-xs font-medium text-red-500 hover:text-red-700 transition-colors"
            >
              Vaciar
            </button>
          )}
        </div>

        {/* Selector y Registro Rápido de Cliente */}
        <POSCustomerSelector
          selectedCustomer={selectedCustomer}
          onSelectCustomer={handleSelectCustomer}
          onResetCustomer={handleResetCustomer}
        />

        {/* Lista de Ítems */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-400 space-y-3">
              <ShoppingCart className="h-12 w-12 opacity-20" />
              <p className="text-sm">El carrito está vacío</p>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.product.id_producto}
                className="flex gap-3 py-2 border-b border-gray-50 last:border-0"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 line-clamp-1">
                    {item.product.nombre}
                  </p>
                  <p className="text-xs text-gray-500">
                    S/. {Number(item.product.precio_venta).toFixed(2)} c/u
                  </p>
                </div>

                <div className="flex flex-col items-end gap-2 shrink-0">
                  <p className="text-sm font-bold text-gray-900">
                    S/. {(Number(item.product.precio_venta) * item.quantity).toFixed(2)}
                  </p>
                  <div className="flex items-center bg-gray-100 rounded-lg">
                    <button
                      onClick={() => updateQuantity(item.product.id_producto, -1)}
                      className="p-1 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded-l-lg transition-colors"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-8 text-center text-xs font-semibold">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateQuantity(item.product.id_producto, 1)}
                      disabled={item.quantity >= item.product.stock_actual}
                      className="p-1 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded-r-lg transition-colors disabled:opacity-50"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                <button
                  onClick={() => removeFromCart(item.product.id_producto)}
                  className="p-1.5 text-gray-400 hover:text-red-500 transition-colors self-start"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Zona Inferior: Totales y Cobro */}
        <div className="p-4 border-t border-gray-100 bg-gray-50/50 rounded-b-xl shrink-0">
          {notification && (
            <div
              className={`mb-4 p-3 rounded-lg text-sm flex items-start gap-2 ${
                notification.type === 'success'
                  ? 'bg-green-50 text-green-700 border border-green-200'
                  : 'bg-red-50 text-red-700 border border-red-200'
              }`}
            >
              {notification.type === 'success' ? (
                <CheckCircle2 className="h-5 w-5 shrink-0" />
              ) : (
                <AlertCircle className="h-5 w-5 shrink-0" />
              )}
              <p>{notification.message}</p>
            </div>
          )}

          {/* Tipo de Comprobante */}
          <div className="grid grid-cols-2 gap-2 mb-3">
            <button
              type="button"
              onClick={() => setTipoComprobante('BOLETA')}
              className={`py-2 px-3 rounded-lg text-xs font-bold border transition-colors flex items-center justify-center gap-1 ${
                tipoComprobante === 'BOLETA'
                  ? 'bg-[var(--color-magnus-50)] border-[var(--color-magnus-500)] text-[var(--color-magnus-600)]'
                  : 'bg-white border-gray-200 text-gray-500'
              }`}
            >
              <Receipt className="h-4 w-4" /> Boleta
            </button>
            <button
              type="button"
              onClick={() => setTipoComprobante('FACTURA')}
              className={`py-2 px-3 rounded-lg text-xs font-bold border transition-colors flex items-center justify-center gap-1 ${
                tipoComprobante === 'FACTURA'
                  ? 'bg-[var(--color-magnus-50)] border-[var(--color-magnus-500)] text-[var(--color-magnus-600)]'
                  : 'bg-white border-gray-200 text-gray-500'
              }`}
            >
              <Receipt className="h-4 w-4" /> Factura
            </button>
          </div>

          {showFacturaWarning && (
            <div className="mb-3 px-2.5 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>Para emitir factura, selecciona o registra un cliente con RUC.</span>
            </div>
          )}

          {/* Totales */}
          <div className="space-y-2 mb-4 text-sm">
            <div className="flex justify-between text-gray-500">
              <span>Subtotal</span>
              <span>S/. {totales.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-gray-500">
              <span>IGV (18%)</span>
              <span>S/. {totales.igv.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-xl font-black text-gray-900 pt-2 border-t border-gray-200">
              <span>Total</span>
              <span>S/. {totales.total.toFixed(2)}</span>
            </div>
          </div>

          <button
            onClick={handleCheckout}
            disabled={cart.length === 0 || isSubmitting}
            className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl text-white bg-[var(--color-magnus-600)] hover:bg-[var(--color-magnus-900)] font-bold text-lg shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]"
          >
            {isSubmitting ? (
              'Procesando...'
            ) : (
              <>
                <CreditCard className="h-5 w-5" />
                Cobrar S/. {totales.total.toFixed(2)}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}