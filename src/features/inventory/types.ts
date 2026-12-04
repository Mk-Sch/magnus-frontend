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

export interface ProductOption {
  id_producto: number;
  codigo_barras: string;
  nombre: string;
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