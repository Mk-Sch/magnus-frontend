import React, { useState, useEffect } from 'react';
import { X, Loader2, AlertCircle, Lock } from 'lucide-react';
import { api } from '../../config/api';
import { DOCUMENT_TYPES, extractApiError } from './types';
import type {
  Customer,
  DocumentType,
  CustomerCreatePayload,
  CustomerUpdatePayload,
} from './types';

export interface CustomerFormInitialValues {
  tipo_documento?: DocumentType;
  numero_documento?: string;
  nombre_razon_social?: string;
}

interface CustomerFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  customerToEdit?: Customer | null;
  initialValues?: CustomerFormInitialValues;
  onSuccess: (customer: Customer) => void;
}

interface FormState {
  tipo_documento: DocumentType;
  numero_documento: string;
  nombre_razon_social: string;
  telefono: string;
  email: string;
}

const INITIAL_FORM: FormState = {
  tipo_documento: 'DNI',
  numero_documento: '',
  nombre_razon_social: '',
  telefono: '',
  email: '',
};

export default function CustomerFormModal({
  isOpen,
  onClose,
  customerToEdit = null,
  initialValues,
  onSuccess,
}: CustomerFormModalProps) {
  const [formData, setFormData] = useState<FormState>(INITIAL_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEditing = Boolean(customerToEdit);
  const isGenericCustomer = customerToEdit?.id_cliente === 1;

  useEffect(() => {
    if (!isOpen) return;
    setError(null);

    if (customerToEdit) {
      setFormData({
        tipo_documento: customerToEdit.tipo_documento,
        numero_documento: customerToEdit.numero_documento,
        nombre_razon_social: customerToEdit.nombre_razon_social,
        telefono: customerToEdit.telefono ?? '',
        email: customerToEdit.email ?? '',
      });
    } else {
      setFormData({
        ...INITIAL_FORM,
        ...initialValues,
      });
    }
  }, [isOpen, customerToEdit, initialValues]);

  if (!isOpen) return null;

  const getDocConfig = (type: DocumentType) => {
    switch (type) {
      case 'DNI':
        return { maxLength: 8, numericOnly: true, placeholder: '8 dígitos numéricos' };
      case 'RUC':
        return { maxLength: 11, numericOnly: true, placeholder: '11 dígitos numéricos' };
      default:
        return { maxLength: 15, numericOnly: false, placeholder: 'Entre 4 y 15 caracteres' };
    }
  };

  const docConfig = getDocConfig(formData.tipo_documento);

  const handleDocumentTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newType = e.target.value as DocumentType;
    const nextConfig = getDocConfig(newType);

    let sanitizedNumber = formData.numero_documento;
    if (nextConfig.numericOnly) {
      sanitizedNumber = sanitizedNumber.replace(/\D/g, '');
    }
    sanitizedNumber = sanitizedNumber.slice(0, nextConfig.maxLength);

    setFormData((prev) => ({
      ...prev,
      tipo_documento: newType,
      numero_documento: sanitizedNumber,
    }));
  };

  const handleDocumentNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value;
    if (docConfig.numericOnly) {
      value = value.replace(/\D/g, '');
    }
    value = value.slice(0, docConfig.maxLength);
    setFormData((prev) => ({ ...prev, numero_documento: value }));
  };

  const validateForm = (): string | null => {
    const doc = formData.numero_documento.trim();
    const name = formData.nombre_razon_social.trim();

    if (!isGenericCustomer) {
      if (formData.tipo_documento === 'DNI' && !/^\d{8}$/.test(doc)) {
        return 'El DNI debe tener exactamente 8 dígitos numéricos.';
      }
      if (formData.tipo_documento === 'RUC' && !/^\d{11}$/.test(doc)) {
        return 'El RUC debe tener exactamente 11 dígitos numéricos.';
      }
      if (
        formData.tipo_documento !== 'DNI' &&
        formData.tipo_documento !== 'RUC' &&
        (doc.length < 4 || doc.length > 15)
      ) {
        return 'El número de documento debe tener entre 4 y 15 caracteres.';
      }
    }

    if (name.length < 2 || name.length > 150) {
      return 'El nombre o razón social debe tener entre 2 y 150 caracteres.';
    }

    if (formData.telefono.trim().length > 20) {
      return 'El teléfono no puede superar los 20 caracteres.';
    }

    const email = formData.email.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return 'Ingresa un correo electrónico válido.';
    }

    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const normalizedTelefono = formData.telefono.trim() || null;
      const normalizedEmail = formData.email.trim() || null;

      let responseData: Customer;

      if (isEditing && customerToEdit) {
        // Para el cliente genérico (id 1) no enviamos los campos de documento
        const payload: CustomerUpdatePayload = isGenericCustomer
          ? {
              nombre_razon_social: formData.nombre_razon_social.trim(),
              telefono: normalizedTelefono,
              email: normalizedEmail,
            }
          : {
              tipo_documento: formData.tipo_documento,
              numero_documento: formData.numero_documento.trim(),
              nombre_razon_social: formData.nombre_razon_social.trim(),
              telefono: normalizedTelefono,
              email: normalizedEmail,
            };

        const res = await api.put<Customer>(
          `/pos/customers/${customerToEdit.id_cliente}`,
          payload
        );
        responseData = res.data;
      } else {
        const payload: CustomerCreatePayload = {
          tipo_documento: formData.tipo_documento,
          numero_documento: formData.numero_documento.trim(),
          nombre_razon_social: formData.nombre_razon_social.trim(),
          telefono: normalizedTelefono,
          email: normalizedEmail,
        };

        const res = await api.post<Customer>('/pos/customers', payload);
        responseData = res.data;
      }

      onSuccess(responseData);
      onClose();
    } catch (err) {
      setError(extractApiError(err, 'No se pudo guardar el cliente.'));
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
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              {isEditing ? 'Editar Cliente' : 'Registrar Nuevo Cliente'}
            </h2>
            {isGenericCustomer && (
              <p className="text-xs text-amber-600 mt-1 flex items-center gap-1">
                <Lock className="h-3.5 w-3.5" />
                Cliente genérico del sistema: el documento no puede modificarse.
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

          <form id="customerForm" onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tipo de Documento *
                </label>
                <select
                  value={formData.tipo_documento}
                  onChange={handleDocumentTypeChange}
                  disabled={isGenericCustomer}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--color-magnus-500)] outline-none bg-white disabled:bg-gray-100 disabled:text-gray-500 disabled:cursor-not-allowed"
                >
                  {DOCUMENT_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Número de Documento *
                </label>
                <input
                  required
                  type="text"
                  inputMode={docConfig.numericOnly ? 'numeric' : 'text'}
                  maxLength={docConfig.maxLength}
                  value={formData.numero_documento}
                  onChange={handleDocumentNumberChange}
                  disabled={isGenericCustomer}
                  placeholder={docConfig.placeholder}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--color-magnus-500)] outline-none font-mono disabled:bg-gray-100 disabled:text-gray-500 disabled:cursor-not-allowed"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nombre Completo o Razón Social *
              </label>
              <input
                required
                type="text"
                minLength={2}
                maxLength={150}
                value={formData.nombre_razon_social}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, nombre_razon_social: e.target.value }))
                }
                placeholder="Ej. Luis Alberto Paredes Gómez o Empresa S.A.C."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--color-magnus-500)] outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Teléfono
                </label>
                <input
                  type="text"
                  maxLength={20}
                  value={formData.telefono}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, telefono: e.target.value }))
                  }
                  placeholder="Ej. 987654321"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--color-magnus-500)] outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Correo Electrónico
                </label>
                <input
                  type="email"
                  maxLength={100}
                  value={formData.email}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, email: e.target.value }))
                  }
                  placeholder="cliente@correo.com"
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
            form="customerForm"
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
              'Registrar Cliente'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}