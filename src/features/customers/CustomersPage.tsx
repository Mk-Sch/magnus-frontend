import { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Plus,
  Edit,
  Trash2,
  Users,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Phone,
  Mail,
  ShieldCheck,
  X,
} from 'lucide-react';
import { api } from '../../config/api';
import { useAuthStore } from '../../store/authStore';
import { getUserRoleFromToken } from '../../utils/jwt';
import { DOCUMENT_TYPES, extractApiError } from './types';
import type { Customer, DocumentType } from './types';
import CustomerFormModal from './CustomerFormModal';

const PAGE_SIZE = 20;

const DOC_BADGE_STYLES: Record<DocumentType, string> = {
  DNI: 'bg-blue-50 text-blue-700 border-blue-200',
  RUC: 'bg-purple-50 text-purple-700 border-purple-200',
  CE: 'bg-teal-50 text-teal-700 border-teal-200',
  PASAPORTE: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  VARIOS: 'bg-gray-100 text-gray-700 border-gray-200',
};

export default function CustomersPage() {
  const token = useAuthStore((state) => state.token);
  const isAdmin = getUserRoleFromToken(token) === 'ADMINISTRADOR';

  // Listado y filtros
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [docTypeFilter, setDocTypeFilter] = useState<DocumentType | ''>('');
  const [page, setPage] = useState(0);

  // Modales
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Alerta global de la vista (toast inline)
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const showFeedback = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
  };

  const fetchCustomers = useCallback(
    async (search: string, tipoDoc: DocumentType | '', currentPage: number) => {
      setIsLoading(true);
      try {
        const params: Record<string, string | number> = {
          skip: currentPage * PAGE_SIZE,
          limit: PAGE_SIZE,
        };

        const trimmedSearch = search.trim();
        if (trimmedSearch.length >= 2) {
          params.search = trimmedSearch;
        }
        if (tipoDoc) {
          params.tipo_documento = tipoDoc;
        }

        const res = await api.get<Customer[]>('/pos/customers', { params });
        setCustomers(res.data);
      } catch (err) {
        showFeedback('error', extractApiError(err, 'Error al cargar los clientes.'));
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // Debounce para búsqueda y cambio de filtros/página
  useEffect(() => {
    const trimmed = searchTerm.trim();
    // Si escribió solo 1 carácter, esperamos a que complete 2 o borre
    if (trimmed.length === 1) return;

    const timer = setTimeout(() => {
      fetchCustomers(trimmed, docTypeFilter, page);
    }, 400);

    return () => clearTimeout(timer);
  }, [searchTerm, docTypeFilter, page, fetchCustomers]);

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    setPage(0);
  };

  const handleDocFilterChange = (value: DocumentType | '') => {
    setDocTypeFilter(value);
    setPage(0);
  };

  const openCreateModal = () => {
    setEditingCustomer(null);
    setIsFormModalOpen(true);
  };

  const openEditModal = (customer: Customer) => {
    setEditingCustomer(customer);
    setIsFormModalOpen(true);
  };

  const handleFormSuccess = (savedCustomer: Customer) => {
    showFeedback(
      'success',
      editingCustomer
        ? `Cliente "${savedCustomer.nombre_razon_social}" actualizado.`
        : `Cliente "${savedCustomer.nombre_razon_social}" registrado con éxito.`
    );
    fetchCustomers(searchTerm.trim(), docTypeFilter, page);
  };

  const handleConfirmDelete = async () => {
    if (!customerToDelete) return;
    setIsDeleting(true);

    try {
      await api.delete(`/pos/customers/${customerToDelete.id_cliente}`);
      showFeedback(
        'success',
        `Cliente "${customerToDelete.nombre_razon_social}" eliminado correctamente.`
      );
      setCustomerToDelete(null);
      fetchCustomers(searchTerm.trim(), docTypeFilter, page);
    } catch (err) {
      setCustomerToDelete(null);
      showFeedback('error', extractApiError(err, 'No se pudo eliminar el cliente.'));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6 relative">
      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Users className="h-6 w-6 text-[var(--color-magnus-500)]" />
            Clientes
          </h1>
          <p className="text-sm text-gray-500">
            Administra el directorio de personas y empresas para facturación y boletas.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 bg-[var(--color-magnus-600)] hover:bg-[var(--color-magnus-900)] text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors shadow-sm"
        >
          <Plus className="h-4 w-4" />
          Nuevo Cliente
        </button>
      </div>

      {/* Alerta de feedback */}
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
            onClick={() => setFeedback(null)}
            className="p-1 rounded-md hover:bg-black/5 transition-colors"
            aria-label="Cerrar alerta"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Barra de búsqueda y filtro */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col sm:flex-row gap-4 justify-between">
        <div className="w-full sm:max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por DNI, RUC o nombre/razón social..."
              value={searchTerm}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-magnus-500)] focus:bg-white transition-all"
            />
          </div>
          {searchTerm.trim().length === 1 && (
            <p className="text-xs text-amber-600 mt-1.5">
              Escribe al menos 2 caracteres para iniciar la búsqueda.
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="docTypeFilter" className="text-sm text-gray-500 whitespace-nowrap">
            Documento:
          </label>
          <select
            id="docTypeFilter"
            value={docTypeFilter}
            onChange={(e) => handleDocFilterChange(e.target.value as DocumentType | '')}
            className="border border-gray-200 bg-white text-gray-700 px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-magnus-500)]"
          >
            <option value="">Todos</option>
            {DOCUMENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabla de clientes */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-600 whitespace-nowrap">
            <thead className="bg-gray-50 border-b border-gray-100 text-gray-900">
              <tr>
                <th className="px-6 py-4 font-semibold">Documento</th>
                <th className="px-6 py-4 font-semibold">Nombre / Razón Social</th>
                <th className="px-6 py-4 font-semibold">Contacto</th>
                <th className="px-6 py-4 font-semibold text-center w-32">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center">
                    <Loader2 className="h-8 w-8 animate-spin text-[var(--color-magnus-500)] mx-auto" />
                    <p className="mt-2 text-gray-500">Cargando clientes...</p>
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-gray-500">
                    No se encontraron clientes con los filtros aplicados.
                  </td>
                </tr>
              ) : (
                customers.map((customer) => {
                  const isGeneric = customer.id_cliente === 1;

                  return (
                    <tr key={customer.id_cliente} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold border ${
                              DOC_BADGE_STYLES[customer.tipo_documento]
                            }`}
                          >
                            {customer.tipo_documento}
                          </span>
                          <span className="font-mono text-sm text-gray-800">
                            {customer.numero_documento}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <span
                            className="font-medium text-gray-900 truncate max-w-xs sm:max-w-md"
                            title={customer.nombre_razon_social}
                          >
                            {customer.nombre_razon_social}
                          </span>
                          {isGeneric && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
                              <ShieldCheck className="h-3 w-3" />
                              Por defecto
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-0.5 text-xs text-gray-500">
                          {customer.telefono ? (
                            <span className="inline-flex items-center gap-1.5">
                              <Phone className="h-3.5 w-3.5 text-gray-400" />
                              {customer.telefono}
                            </span>
                          ) : null}
                          {customer.email ? (
                            <span className="inline-flex items-center gap-1.5">
                              <Mail className="h-3.5 w-3.5 text-gray-400" />
                              {customer.email}
                            </span>
                          ) : null}
                          {!customer.telefono && !customer.email && (
                            <span className="text-gray-400 italic">Sin datos de contacto</span>
                          )}
                        </div>
                      </td>

                      <td className="px-6 py-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => openEditModal(customer)}
                            className="p-1.5 text-gray-400 hover:text-[var(--color-magnus-600)] hover:bg-[var(--color-magnus-50)] rounded-md transition-colors"
                            title="Editar cliente"
                          >
                            <Edit className="h-4 w-4" />
                          </button>

                          {isAdmin && !isGeneric && (
                            <button
                              onClick={() => setCustomerToDelete(customer)}
                              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                              title="Eliminar cliente"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Paginación */}
        <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between bg-gray-50">
          <p className="text-sm text-gray-500">
            Página <span className="font-medium text-gray-900">{page + 1}</span> ·{' '}
            <span className="font-medium text-gray-900">{customers.length}</span> registros
            mostrados
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0 || isLoading}
              className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm text-gray-600 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Anterior
            </button>
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={customers.length < PAGE_SIZE || isLoading}
              className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm text-gray-600 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Siguiente
            </button>
          </div>
        </div>
      </div>

      {/* Modal Crear / Editar */}
      <CustomerFormModal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        customerToEdit={editingCustomer}
        onSuccess={handleFormSuccess}
      />

      {/* Modal de Confirmación de Eliminación */}
      {customerToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm"
            onClick={() => !isDeleting && setCustomerToDelete(null)}
          />
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md relative z-10 p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-full bg-red-50 text-red-600 shrink-0">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Eliminar Cliente</h3>
                <p className="text-sm text-gray-600 mt-1">
                  ¿Estás seguro de eliminar a{' '}
                  <span className="font-semibold text-gray-900">
                    {customerToDelete.nombre_razon_social}
                  </span>{' '}
                  ({customerToDelete.tipo_documento} {customerToDelete.numero_documento})? Esta
                  acción no se puede deshacer.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCustomerToDelete(null)}
                disabled={isDeleting}
                className="px-4 py-2 border border-gray-300 text-gray-700 bg-white rounded-lg hover:bg-gray-50 text-sm font-medium"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium disabled:opacity-70"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Eliminando...
                  </>
                ) : (
                  'Sí, eliminar'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}