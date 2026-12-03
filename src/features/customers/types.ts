import axios from 'axios';

export type DocumentType = 'DNI' | 'RUC' | 'CE' | 'PASAPORTE' | 'VARIOS';

export const DOCUMENT_TYPES: DocumentType[] = [
  'DNI',
  'RUC',
  'CE',
  'PASAPORTE',
  'VARIOS',
];

export interface Customer {
  id_cliente: number;
  tipo_documento: DocumentType;
  numero_documento: string;
  nombre_razon_social: string;
  telefono: string | null;
  email: string | null;
  created_at: string;
  updated_at: string;
}

export interface CustomerCreatePayload {
  tipo_documento: DocumentType;
  numero_documento: string;
  nombre_razon_social: string;
  telefono: string | null;
  email: string | null;
}

export type CustomerUpdatePayload = Partial<CustomerCreatePayload>;

interface FastApiValidationItem {
  msg?: string;
  loc?: (string | number)[];
}

interface ApiErrorResponse {
  detail?: string | FastApiValidationItem[];
}

export function extractApiError(err: unknown, fallback: string): string {
  if (axios.isAxiosError<ApiErrorResponse>(err)) {
    const detail = err.response?.data?.detail;
    if (typeof detail === 'string' && detail.trim()) {
      return detail;
    }
    if (Array.isArray(detail) && detail.length > 0) {
      const first = detail[0];
      if (first?.msg) return first.msg;
    }
  }
  return fallback;
}