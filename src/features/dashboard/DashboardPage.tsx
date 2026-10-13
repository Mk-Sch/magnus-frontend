import { useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ShoppingBag, DollarSign, PackageCheck, Loader2 } from 'lucide-react';
import { api } from '../../config/api';

// Interfaz exacta del backend
interface DashboardMetrics {
  ventas_totales_hoy: number;
  cantidad_operaciones_hoy: number;
  valorizacion_total_almacen: number;
}

// Datos simulados para el gráfico (Hasta que el backend tenga un endpoint de datos históricos)
const mockChartData = [
  { name: 'Lun', ingresos: 4000, costos: 2400 },
  { name: 'Mar', ingresos: 3000, costos: 1398 },
  { name: 'Mié', ingresos: 9800, costos: 5200 },
  { name: 'Jue', ingresos: 3908, costos: 2780 },
  { name: 'Vie', ingresos: 4800, costos: 1890 },
  { name: 'Sáb', ingresos: 8300, costos: 4300 },
  { name: 'Dom', ingresos: 12000, costos: 7500 },
];

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const response = await api.get('/dashboard/metrics');
        setMetrics(response.data);
      } catch (error) {
        console.error("Error al cargar métricas del dashboard:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchMetrics();
  }, []);

  return (
    <div className="space-y-6">
      {/* Saludo y Filtro */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Resumen del Negocio</h1>
          <p className="text-sm text-gray-500">Métricas de rendimiento de Magnus Compras</p>
        </div>
        <select className="bg-white border border-gray-300 text-gray-700 text-sm rounded-lg focus:ring-[var(--color-magnus-500)] focus:border-[var(--color-magnus-500)] block px-3 py-2 outline-none cursor-pointer">
          <option>Hoy</option>
          {/* Opciones futuras cuando el backend lo soporte */}
          <option disabled>Últimos 7 días (Próximamente)</option>
          <option disabled>Este mes (Próximamente)</option>
        </select>
      </div>

      {/* Tarjetas KPI conectadas a la API */}
      {isLoading ? (
        <div className="h-32 flex items-center justify-center bg-white rounded-xl shadow-sm border border-gray-100">
          <Loader2 className="h-8 w-8 animate-spin text-[var(--color-magnus-500)]" />
        </div>
      ) : metrics ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <KPICard 
            title="Ventas de Hoy" 
            value={`S/. ${Number(metrics.ventas_totales_hoy).toFixed(2)}`}
            icon={ShoppingBag} 
            color="magnus" 
            subtitle="Ingresos totales generados hoy"
          />
          <KPICard 
            title="Operaciones" 
            value={metrics.cantidad_operaciones_hoy.toString()} 
            icon={PackageCheck} 
            color="green" 
            subtitle="Tickets / Facturas emitidas hoy"
          />
          <KPICard 
            title="Valor del Almacén" 
            value={`S/. ${Number(metrics.valorizacion_total_almacen).toFixed(2)}`} 
            icon={DollarSign} 
            color="orange" 
            subtitle="Capital invertido en stock actual"
          />
        </div>
      ) : (
        <div className="p-4 bg-red-50 text-red-600 rounded-lg border border-red-200">
          No se pudieron cargar las métricas. Verifica tu conexión al servidor.
        </div>
      )}

      {/* Gráfico Principal (Mantiene los datos simulados por ahora) */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-lg font-bold text-gray-900">Ingresos vs Costos (Histórico)</h2>
          <button className="text-sm font-medium text-[var(--color-magnus-600)] hover:text-[var(--color-magnus-900)]">Ver reporte completo &rarr;</button>
        </div>
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={mockChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorIngresos" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-magnus-500)" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="var(--color-magnus-500)" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorCostos" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#9CA3AF" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#9CA3AF" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6B7280' }} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6B7280' }} tickFormatter={(value) => `S/.${value/1000}k`} />
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
              <Tooltip 
                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                formatter={(value) => [`S/. ${value}`, undefined]}
              />
              <Area type="monotone" dataKey="ingresos" name="Ingresos" stroke="var(--color-magnus-500)" strokeWidth={3} fillOpacity={1} fill="url(#colorIngresos)" />
              <Area type="monotone" dataKey="costos" name="Costos" stroke="#9CA3AF" strokeWidth={3} fillOpacity={1} fill="url(#colorCostos)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

// Subcomponente simplificado para las métricas reales
function KPICard({ title, value, icon: Icon, color, subtitle }: any) {
  return (
    <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start">
        <div>
          <p className="text-sm font-medium text-gray-500 mb-1">{title}</p>
          <h3 className="text-2xl font-bold text-gray-900">{value}</h3>
        </div>
        <div className={`p-2 rounded-lg ${
          color === 'magnus' ? 'bg-[var(--color-magnus-50)] text-[var(--color-magnus-600)]' : 
          color === 'green' ? 'bg-green-50 text-green-600' : 
          'bg-orange-50 text-orange-600'
        }`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <div className="mt-4 text-xs text-gray-400">
        {subtitle}
      </div>
    </div>
  );
}