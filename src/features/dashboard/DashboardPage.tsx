import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ShoppingBag, TrendingUp, DollarSign, PackageCheck } from 'lucide-react';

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
  return (
    <div className="space-y-6">
      {/* Saludo y Filtro */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Resumen del Negocio</h1>
          <p className="text-sm text-gray-500">Métricas de rendimiento de Magnus Compras</p>
        </div>
        <select className="bg-white border border-gray-300 text-gray-700 text-sm rounded-lg focus:ring-[var(--color-magnus-500)] focus:border-[var(--color-magnus-500)] block px-3 py-2 outline-none cursor-pointer">
          <option>Últimos 7 días</option>
          <option>Este mes</option>
          <option>Año actual</option>
        </select>
      </div>

      {/* Tarjetas KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPICard title="Nuevas Ventas" value="S/. 22,880.50" icon={ShoppingBag} trend="+12.5%" color="magnus" />
        <KPICard title="Costo de Mercadería" value="S/. 8,768.00" icon={DollarSign} trend="-2.4%" color="red" />
        <KPICard title="Ganancia Bruta" value="S/. 14,112.50" icon={TrendingUp} trend="+8.1%" color="green" />
        <KPICard title="Artículos Vendidos" value="156" icon={PackageCheck} trend="+14" color="orange" isNumber />
      </div>

      {/* Gráfico Principal */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-lg font-bold text-gray-900">Ingresos vs Costos</h2>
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

// Subcomponente para mantener el código limpio
function KPICard({ title, value, icon: Icon, trend, color, isNumber = false }: any) {
  const isPositive = trend.includes('+');
  return (
    <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start">
        <div>
          <p className="text-sm font-medium text-gray-500 mb-1">{title}</p>
          <h3 className="text-2xl font-bold text-gray-900">{value}</h3>
        </div>
        <div className={`p-2 rounded-lg ${color === 'magnus' ? 'bg-[var(--color-magnus-50)] text-[var(--color-magnus-600)]' : 'bg-gray-50 text-gray-600'}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      <div className="mt-4 flex items-center text-sm">
        <span className={`font-medium ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
          {trend}
        </span>
        <span className="text-gray-400 ml-2">vs mes anterior</span>
      </div>
    </div>
  );
}