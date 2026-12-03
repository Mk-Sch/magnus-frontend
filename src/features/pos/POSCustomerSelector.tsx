import { useState, useEffect, useRef } from 'react';
import { Search, User, UserPlus, X, Loader2, Check } from 'lucide-react';
import { api } from '../../config/api';
import CustomerFormModal from '../customers/CustomerFormModal';
import type { CustomerFormInitialValues } from '../customers/CustomerFormModal';
import type { Customer } from '../customers/types';

interface POSCustomerSelectorProps {
  selectedCustomer: Customer;
  onSelectCustomer: (customer: Customer) => void;
  onResetCustomer: () => void;
}

function parseSearchToInitialValues(rawValue: string): CustomerFormInitialValues {
  const trimmed = rawValue.trim();
  if (!trimmed) return {};

  // Solo dígitos: detecta DNI, RUC o CE
  if (/^\d+$/.test(trimmed)) {
    if (trimmed.length === 11) {
      return { tipo_documento: 'RUC', numero_documento: trimmed };
    }
    if (trimmed.length <= 8) {
      return { tipo_documento: 'DNI', numero_documento: trimmed };
    }
    if (trimmed.length === 10 && /^(10|15|17|20)/.test(trimmed)) {
      return { tipo_documento: 'RUC', numero_documento: trimmed };
    }
    return { tipo_documento: 'CE', numero_documento: trimmed.slice(0, 15) };
  }

  // Alfanumérico sin espacios con al menos una letra y un dígito (Pasaporte)
  if (/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z0-9]{4,15}$/.test(trimmed)) {
    return { tipo_documento: 'PASAPORTE', numero_documento: trimmed.toUpperCase() };
  }

  // Texto libre: nombre o razón social
  const looksLikeCompany = /\b(S\.?A\.?C\.?|S\.?A\.?|S\.?R\.?L\.?|E\.?I\.?R\.?L\.?)\b/i.test(
    trimmed
  );

  return {
    tipo_documento: looksLikeCompany ? 'RUC' : 'DNI',
    nombre_razon_social: trimmed,
  };
}

export default function POSCustomerSelector({
  selectedCustomer,
  onSelectCustomer,
  onResetCustomer,
}: POSCustomerSelectorProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [results, setResults] = useState<Customer[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [modalInitialValues, setModalInitialValues] = useState<
    CustomerFormInitialValues | undefined
  >(undefined);

  const containerRef = useRef<HTMLDivElement>(null);
  const isDefaultCustomer = selectedCustomer.id_cliente === 1;

  // Cerrar desplegable al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Búsqueda con debounce (mínimo 2 caracteres)
  useEffect(() => {
    const trimmed = searchTerm.trim();

    if (trimmed.length < 2) {
      setResults([]);
      setIsSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await api.get<Customer[]>('/pos/customers', {
          params: { search: trimmed, limit: 8 },
        });
        setResults(res.data);
      } catch (err) {
        console.error('Error buscando clientes en POS:', err);
        setResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  const openQuickCreateModal = () => {
    setModalInitialValues(parseSearchToInitialValues(searchTerm));
    setIsDropdownOpen(false);
    setIsCreateModalOpen(true);
  };

  const handleSelect = (customer: Customer) => {
    onSelectCustomer(customer);
    setSearchTerm('');
    setResults([]);
    setIsDropdownOpen(false);
  };

  const handleCustomerCreated = (newCustomer: Customer) => {
    onSelectCustomer(newCustomer);
    setSearchTerm('');
    setResults([]);
    setIsDropdownOpen(false);
  };

  return (
    <div ref={containerRef} className="p-3 border-b border-gray-100 bg-white space-y-2.5 shrink-0">
      {/* Cliente actualmente seleccionado */}
      <div
        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs ${
          isDefaultCustomer
            ? 'bg-gray-50 border-gray-200 text-gray-700'
            : 'bg-[var(--color-magnus-50)] border-[var(--color-magnus-500)]/30 text-gray-900'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <User
            className={`h-4 w-4 shrink-0 ${
              isDefaultCustomer ? 'text-gray-400' : 'text-[var(--color-magnus-600)]'
            }`}
          />
          <div className="min-w-0">
            <p className="font-semibold truncate" title={selectedCustomer.nombre_razon_social}>
              {selectedCustomer.nombre_razon_social}
            </p>
            <p className="text-[11px] text-gray-500 font-mono">
              {selectedCustomer.tipo_documento}: {selectedCustomer.numero_documento}
            </p>
          </div>
        </div>

        {!isDefaultCustomer && (
          <button
            type="button"
            onClick={onResetCustomer}
            title="Volver a Cliente Varios"
            className="p-1 text-gray-400 hover:text-red-600 hover:bg-white rounded-md transition-colors shrink-0"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Buscador rápido + botón de creación */}
      <div className="relative flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
          <input
            type="text"
            value={searchTerm}
            onFocus={() => setIsDropdownOpen(true)}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setIsDropdownOpen(true);
            }}
            placeholder="Buscar cliente (DNI, RUC o nombre)..."
            className="w-full pl-8 pr-7 py-1.5 text-xs border border-gray-200 rounded-lg bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--color-magnus-500)] transition-all"
          />
          {isSearching && (
            <Loader2 className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 animate-spin text-[var(--color-magnus-500)]" />
          )}
        </div>

        <button
          type="button"
          onClick={openQuickCreateModal}
          title="Registrar nuevo cliente"
          className="px-2.5 py-1.5 bg-[var(--color-magnus-50)] text-[var(--color-magnus-600)] hover:bg-[var(--color-magnus-600)] hover:text-white border border-[var(--color-magnus-500)]/20 rounded-lg transition-colors flex items-center gap-1 text-xs font-semibold shrink-0"
        >
          <UserPlus className="h-3.5 w-3.5" />
          Nuevo
        </button>

        {/* Desplegable de resultados */}
        {isDropdownOpen && searchTerm.trim().length > 0 && (
          <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-gray-200 rounded-xl shadow-lg z-30 max-h-56 overflow-y-auto">
            {searchTerm.trim().length < 2 ? (
              <div className="px-3 py-2.5 text-xs text-gray-500">
                Escribe al menos 2 caracteres para buscar...
              </div>
            ) : isSearching ? (
              <div className="px-3 py-3 text-xs text-gray-500 flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--color-magnus-500)]" />
                Buscando clientes...
              </div>
            ) : results.length === 0 ? (
              <div className="p-3 text-center space-y-2">
                <p className="text-xs text-gray-500">
                  No se encontró ningún cliente para "{searchTerm.trim()}".
                </p>
                <button
                  type="button"
                  onClick={openQuickCreateModal}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-magnus-600)] hover:underline"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Registrar nuevo cliente
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-gray-100">
                {results.map((customer) => {
                  const isSelected = customer.id_cliente === selectedCustomer.id_cliente;
                  return (
                    <li key={customer.id_cliente}>
                      <button
                        type="button"
                        onClick={() => handleSelect(customer)}
                        className={`w-full text-left px-3 py-2 hover:bg-gray-50 transition-colors flex items-center justify-between gap-2 ${
                          isSelected ? 'bg-[var(--color-magnus-50)]/60' : ''
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-gray-900 truncate">
                            {customer.nombre_razon_social}
                          </p>
                          <p className="text-[11px] text-gray-500 font-mono">
                            {customer.tipo_documento} · {customer.numero_documento}
                          </p>
                        </div>
                        {isSelected && (
                          <Check className="h-4 w-4 text-[var(--color-magnus-600)] shrink-0" />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Modal reutilizable para registro rápido */}
      <CustomerFormModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        initialValues={modalInitialValues}
        onSuccess={handleCustomerCreated}
      />
    </div>
  );
}