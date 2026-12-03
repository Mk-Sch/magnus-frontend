import React, { useState, useEffect, useMemo } from 'react';
import { Search, Plus, Edit, Trash2, X, Loader2, Tags, AlertCircle } from 'lucide-react';
import { api } from '../../config/api';

// --- INTERFACES ---
interface Category {
  id_categoria: number;
  nombre: string;
  descripcion: string;
  estado: boolean;
}

export default function CategoriesPage() {
  // Estados principales
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Estados del Modal (Sirve para Crear y Editar)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Estado del Formulario
  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: ''
  });

  // --- 1. LEER CATEGORÍAS (GET) ---
  const fetchCategories = async () => {
    setIsLoading(true);
    try {
      // Usamos el parámetro que indica la API para traer también las inactivas
      const response = await api.get('/inventory/categories?include_inactive=true');
      setCategories(response.data);
    } catch (err) {
      console.error("Error al cargar categorías:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  // Filtro en el Frontend (Búsqueda ultrarrápida sin llamar al backend)
  const filteredCategories = useMemo(() => {
    return categories.filter(cat => 
      cat.nombre.toLowerCase().includes(searchTerm.toLowerCase()) || 
      (cat.descripcion && cat.descripcion.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  }, [categories, searchTerm]);

  // --- MANEJO DEL MODAL ---
  const openCreateModal = () => {
    setEditingCategory(null);
    setFormData({ nombre: '', descripcion: '' });
    setError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (category: Category) => {
    setEditingCategory(category);
    setFormData({ 
      nombre: category.nombre, 
      descripcion: category.descripcion || '' 
    });
    setError(null);
    setIsModalOpen(true);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // --- 2. CREAR (POST) O ACTUALIZAR (PUT) ---
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      if (editingCategory) {
        // Modo Edición
        await api.put(`/inventory/categories/${editingCategory.id_categoria}`, formData);
      } else {
        // Modo Creación
        await api.post('/inventory/categories', formData);
      }
      
      setIsModalOpen(false);
      fetchCategories(); // Recargamos la lista

    } catch (err: any) {
      setError(err.response?.data?.detail || 'Error al guardar la categoría');
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- 3. DESHABILITAR (PATCH) ---
  const handleDisable = async (id_categoria: number, nombre: string) => {
    if (!window.confirm(`¿Estás seguro de que deseas deshabilitar la categoría "${nombre}"?`)) {
      return;
    }

    try {
      await api.patch(`/inventory/categories/${id_categoria}/disable`);
      fetchCategories(); // Recargamos para ver el cambio de estado
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Error al deshabilitar la categoría');
    }
  };

  return (
    <div className="space-y-6 relative">
      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Tags className="h-6 w-6 text-[var(--color-magnus-500)]" />
            Categorías
          </h1>
          <p className="text-sm text-gray-500">Administra las agrupaciones de tus productos.</p>
        </div>
        <button 
          onClick={openCreateModal}
          className="flex items-center gap-2 bg-[var(--color-magnus-600)] hover:bg-[var(--color-magnus-900)] text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors shadow-sm"
        >
          <Plus className="h-4 w-4" />
          Nueva Categoría
        </button>
      </div>

      {/* Buscador */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input 
            type="text" 
            placeholder="Buscar categoría..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-magnus-500)] focus:bg-white transition-all"
          />
        </div>
      </div>

      {/* Tabla */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-600 whitespace-nowrap">
            <thead className="bg-gray-50 border-b border-gray-100 text-gray-900">
              <tr>
                <th className="px-6 py-4 font-semibold w-16 text-center">ID</th>
                <th className="px-6 py-4 font-semibold">Nombre</th>
                <th className="px-6 py-4 font-semibold">Descripción</th>
                <th className="px-6 py-4 font-semibold text-center w-32">Estado</th>
                <th className="px-6 py-4 font-semibold text-center w-32">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <Loader2 className="h-8 w-8 animate-spin text-[var(--color-magnus-500)] mx-auto" />
                  </td>
                </tr>
              ) : filteredCategories.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                    No se encontraron categorías.
                  </td>
                </tr>
              ) : (
                filteredCategories.map((cat) => (
                  <tr key={cat.id_categoria} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4 text-center text-gray-400 font-mono">#{cat.id_categoria}</td>
                    <td className="px-6 py-4 font-medium text-gray-900">{cat.nombre}</td>
                    <td className="px-6 py-4 truncate max-w-xs">{cat.descripcion || <span className="text-gray-400 italic">Sin descripción</span>}</td>
                    <td className="px-6 py-4 text-center">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border
                        ${cat.estado 
                          ? 'bg-green-50 text-green-700 border-green-200' 
                          : 'bg-red-50 text-red-700 border-red-200'}
                      `}>
                        {cat.estado ? 'Activa' : 'Inactiva'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button 
                          onClick={() => openEditModal(cat)}
                          className="p-1.5 text-gray-400 hover:text-[var(--color-magnus-600)] hover:bg-[var(--color-magnus-50)] rounded-md transition-colors" 
                          title="Editar"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        {/* Solo mostramos el botón de deshabilitar si la categoría está activa */}
                        {cat.estado && (
                          <button 
                            onClick={() => handleDisable(cat.id_categoria, cat.nombre)}
                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors" 
                            title="Deshabilitar"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* --- MODAL CREAR / EDITAR --- */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm" onClick={() => !isSubmitting && setIsModalOpen(false)}></div>
          
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md relative z-10 flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-900">
                {editingCategory ? 'Editar Categoría' : 'Nueva Categoría'}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-md hover:bg-gray-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6">
              {error && (
                <div className="mb-4 bg-red-50 text-red-700 px-4 py-3 rounded-lg text-sm border border-red-200 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form id="categoryForm" onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nombre *</label>
                  <input 
                    required 
                    type="text" 
                    name="nombre" 
                    value={formData.nombre} 
                    onChange={handleInputChange} 
                    placeholder="Ej. Monitores OLED" 
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--color-magnus-500)] outline-none" 
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
                  <textarea 
                    name="descripcion" 
                    value={formData.descripcion} 
                    onChange={handleInputChange} 
                    placeholder="Detalles sobre esta categoría..." 
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--color-magnus-500)] outline-none resize-none" 
                  />
                </div>
              </form>
            </div>

            <div className="p-6 border-t border-gray-100 bg-gray-50 flex justify-end gap-3 rounded-b-2xl">
              <button type="button" onClick={() => setIsModalOpen(false)} disabled={isSubmitting} className="px-4 py-2 border border-gray-300 text-gray-700 bg-white rounded-lg hover:bg-gray-50 text-sm font-medium transition-colors">
                Cancelar
              </button>
              <button type="submit" form="categoryForm" disabled={isSubmitting} className="flex items-center gap-2 px-4 py-2 bg-[var(--color-magnus-600)] text-white rounded-lg hover:bg-[var(--color-magnus-900)] text-sm font-medium transition-colors disabled:opacity-70">
                {isSubmitting ? <><Loader2 className="h-4 w-4 animate-spin" /> Guardando...</> : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}