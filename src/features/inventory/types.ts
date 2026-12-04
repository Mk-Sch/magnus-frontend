export type AlertLevel = 'CRITICO' | 'ADVERTENCIA';

export interface StockAlert {
  id_producto: number;
  codigo_barras: string;
  producto: string;
  categoria: string;
  stock_actual: number;
  stock_minimo: number;
  deficit_stock: number;
  nivel_alerta: AlertLevel;
}

export type MovementType =
  | 'INGRESO_COMPRA'
  | 'SALIDA_VENTA'
  | 'AJUSTE_POSITIVO'
  | 'AJUSTE_NEGATIVO'
  | 'DEVOLUCION';

// Tipos permitidos en POST /inventory/products/{id}/stock (excluye SALIDA_VENTA)
export type ManualStockMovementType = Exclude<MovementType, 'SALIDA_VENTA'>;

export interface KardexMovement {
  id_movimiento: number;
  producto: string;
  tipo_movimiento: MovementType;
  cantidad: number;
  stock_anterior: number;
  stock_nuevo: number;
  usuario: string;
  observacion: string | null;
  fecha: string;
}

export interface Product {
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

export interface ProductOption {
  id_producto: number;
  codigo_barras: string;
  nombre: string;
}

export interface CategoryOption {
  id_categoria: number;
  nombre: string;
  estado: boolean;
}

export interface StockMovementResponse {
  id_movimiento: number;
  id_producto: number;
  producto: string;
  tipo_movimiento: ManualStockMovementType;
  cantidad: number;
  stock_anterior: number;
  stock_nuevo: number;
  observacion: string;
  mensaje: string;
}

export const INVENTORY_MANAGER_ROLES = ['ADMINISTRADOR', 'ALMACENERO'] as const;

export function canAccessInventoryModules(role: string | null): boolean {
  if (!role) return false;
  return (INVENTORY_MANAGER_ROLES as readonly string[]).includes(role);
}

export function formatLocalDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;

  const pad = (n: number) => String(n).padStart(2, '0');
  const day = pad(date.getDate());
  const month = pad(date.getMonth() + 1);
  const year = date.getFullYear();
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());

  return `${day}/${month}/${year} ${hours}:${minutes}`;
}

// Evento global para refrescar el badge de alertas del Sidebar sin recargar la página
export const INVENTORY_ALERTS_EVENT = 'magnus:inventory-alerts-updated';

export function notifyInventoryAlertsUpdated(): void {
  window.dispatchEvent(new Event(INVENTORY_ALERTS_EVENT));
}