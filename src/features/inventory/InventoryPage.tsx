import { useState } from 'react';
import { Search, Plus, Filter, MoreVertical, AlertTriangle, Edit, Trash2 } from 'lucide-react';

// 1. Definición de Tipos basados estrictamente en el contrato de la API
interface Product {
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

// 2. Datos simulados (Mock) reflejando la respuesta esperada del GET /api/v1/inventory/products
const mockProducts: Product[] = [
  {
    id_producto: 15,
    codigo_barras: "775000500002",
    nombre: "Cinta para Impresora Matricial Epson LX-350",
    id_categoria: 4,
    nombre_categoria: "Suministros",
    precio_venta: 25.50,
    precio_compra: 15.00,
    stock_actual: 0,
    stock_minimo: 3,
    estado: true
  },
  {
    id_producto: 2,
    codigo_barras: "775000300999",
    nombre: "Monitor Samsung 24 Pulgadas IPS",
    id_categoria: 3,
    nombre_categoria: "Monitores",
    precio_venta: 520.00,
    precio_compra: 410.00,
    stock_actual: 12,
    stock_minimo: 4,
    estado: true
  },
  {
    id_producto: 3,
    codigo_barras: "775012300456",
    nombre: "Tarjeta de Video RTX 4060 Ti 8GB",
    id_categoria: 1,
    nombre_categoria: "Componentes",
    precio_venta: 1850.00,
    precio_compra: 1500.00,
    stock_actual: 2,
    stock_minimo: 5,
    estado: true
  }
];

export default function InventoryPage() {
  const [searchTerm, setSearchTerm] = useState('');
  
  // En un caso real, aquí usaríamos un useEffect o React Query para llamar a:
  // GET /api/v1/inventory/products?search={searchTerm}&skip=0&limit=50
  
  const filteredProducts = mockProducts.filter(p => 
    p.nombre.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.codigo_barras.includes(searchTerm)
  );

  return (
    <div className="space-y-6">
      {/* Cabecera de la página */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Inventario</h1>
          <p className="text-sm text-gray-500">Gestiona los productos, precios y niveles de stock.</p>
        </div>
        <button className="flex items-center gap-2 bg-[var(--color-magnus-600)] hover:bg-[var(--color-magnus-900)] text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[var(--color-magnus-500)]">
          <Plus className="h-4 w-4" />
          Nuevo Producto
        </button>
      </div>

      {/* Controles de Tabla (Buscador y Filtros) */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col sm:flex-row justify-between gap-4">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input 
            type="text" 
            placeholder="Buscar por nombre o código de barras..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-magnus-500)] focus:bg-white transition-all"
          />
        </div>
        <button className="flex items-center justify-center gap-2 border border-gray-200 bg-white text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">
          <Filter className="h-4 w-4" />
          Filtros
        </button>
      </div>

      {/* Tabla de Datos */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-600 whitespace-nowrap">
            <thead className="bg-gray-50 border-b border-gray-100 text-gray-900">
              <tr>
                <th className="px-6 py-4 font-semibold">Producto</th>
                <th className="px-6 py-4 font-semibold">Código</th>
                <th className="px-6 py-4 font-semibold">Categoría</th>
                <th className="px-6 py-4 font-semibold text-right">Precio Venta</th>
                <th className="px-6 py-4 font-semibold text-center">Stock</th>
                <th className="px-6 py-4 font-semibold text-center">Estado</th>
                <th className="px-6 py-4 font-semibold text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredProducts.map((product) => {
                // Lógica visual basada en las reglas del backend para alertas
                const isCriticalStock = product.stock_actual === 0;
                const isLowStock = product.stock_actual > 0 && product.stock_actual <= product.stock_minimo;
                const isGoodStock = product.stock_actual > product.stock_minimo;

                return (
                  <tr key={product.id_producto} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <p className="font-medium text-gray-900 truncate max-w-[250px]" title={product.nombre}>
                        {product.nombre}
                      </p>
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-gray-500">
                      {product.codigo_barras}
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        {product.nombre_categoria}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right font-medium text-gray-900">
                      S/. {product.precio_venta.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex flex-col items-center justify-center">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold
                          ${isCriticalStock ? 'bg-red-50 text-red-700 border border-red-200' : 
                            isLowStock ? 'bg-orange-50 text-orange-700 border border-orange-200' : 
                            'bg-green-50 text-green-700 border border-green-200'}
                        `}>
                          {(isCriticalStock || isLowStock) && <AlertTriangle className="h-3 w-3" />}
                          {product.stock_actual}
                        </span>
                        <span className="text-[10px] text-gray-400 mt-1">Min: {product.stock_minimo}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`inline-flex h-2 w-2 rounded-full ${product.estado ? 'bg-green-500' : 'bg-red-500'}`} title={product.estado ? 'Activo' : 'Inactivo'}></span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button className="p-1.5 text-gray-400 hover:text-[var(--color-magnus-600)] hover:bg-[var(--color-magnus-50)] rounded-md transition-colors" title="Editar">
                          <Edit className="h-4 w-4" />
                        </button>
                        <button className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors" title="Eliminar/Deshabilitar">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              
              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    No se encontraron productos que coincidan con la búsqueda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {/* Paginación simple de ejemplo */}
        <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between bg-gray-50">
          <p className="text-sm text-gray-500">
            Mostrando <span className="font-medium text-gray-900">{filteredProducts.length}</span> resultados
          </p>
          <div className="flex gap-2">
            <button className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm text-gray-600 bg-white hover:bg-gray-50 disabled:opacity-50" disabled>Anterior</button>
            <button className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm text-gray-600 bg-white hover:bg-gray-50">Siguiente</button>
          </div>
        </div>
      </div>
    </div>
  );
}