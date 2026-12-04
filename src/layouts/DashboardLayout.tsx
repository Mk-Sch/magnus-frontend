import { useState, useEffect } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { 
  AlertTriangle, 
  History,
  LayoutDashboard, 
  ShoppingCart, 
  Package, 
  Users, 
  BarChart3, 
  Settings, 
  Search, 
  LogOut,
  Menu,
  Tags,
  X
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { api } from '../config/api';
import { getUserRoleFromToken } from '../utils/jwt';
import {
  canAccessInventoryModules,
  INVENTORY_ALERTS_EVENT,
} from '../features/inventory/types';

export default function DashboardLayout() {
  const token = useAuthStore((state) => state.token);
  const userRole = getUserRoleFromToken(token);
  const canViewAlertsAndKardex = canAccessInventoryModules(userRole);
  const [alertsCount, setAlertsCount] = useState<number>(0);

  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isDesktopCollapsed, setIsDesktopCollapsed] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const logout = useAuthStore((state) => state.logout);
  
  const location = useLocation();

  const isSidebarExpanded = !isDesktopCollapsed || isHovered;

  const toggleSidebar = () => {
    if (window.innerWidth < 1024) {
      setIsMobileOpen(!isMobileOpen);
    } else {
      setIsDesktopCollapsed(!isDesktopCollapsed);
    }
  };

  useEffect(() => {
    if (!canViewAlertsAndKardex) return;

    let isMounted = true;
    const loadAlertsCount = () => {
      api
        .get<unknown[]>('/inventory/alerts')
        .then((res) => {
          if (isMounted) setAlertsCount(res.data.length);
        })
        .catch(() => {
          // Silencioso en el layout para no interrumpir la navegación
        });
    };

    loadAlertsCount();
    window.addEventListener(INVENTORY_ALERTS_EVENT, loadAlertsCount);

    return () => {
      isMounted = false;
      window.removeEventListener(INVENTORY_ALERTS_EVENT, loadAlertsCount);
    };
  }, [canViewAlertsAndKardex, location.pathname]);

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Punto de Venta', href: '/dashboard/pos', icon: ShoppingCart },
    { name: 'Inventario', href: '/dashboard/inventario', icon: Package },
    ...(canViewAlertsAndKardex
      ? [
          {
            name: 'Alertas Stock',
            href: '/dashboard/alertas',
            icon: AlertTriangle,
            badge: alertsCount,
          },
          { name: 'Kardex', href: '/dashboard/kardex', icon: History },
        ]
      : []),
    { name: 'Categorías', href: '/dashboard/categorias', icon: Tags },
    { name: 'Clientes', href: '/dashboard/clientes', icon: Users },
    { name: 'Reportes', href: '/dashboard/reportes', icon: BarChart3 },
    { name: 'Configuración', href: '/dashboard/configuracion', icon: Settings },
  ];

  return (
    <div className="min-h-screen flex bg-gray-50 overflow-hidden relative">
      
      {/* Backdrop para móviles */}
      {isMobileOpen && (
        <div 
          className="fixed inset-0 z-40 bg-gray-900/40 backdrop-blur-sm transition-opacity lg:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar Principal */}
      <aside 
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={`
          fixed inset-y-0 left-0 z-50 bg-white border-r border-gray-200 flex flex-col transition-all duration-300 ease-in-out
          ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'} 
          lg:translate-x-0
          ${isSidebarExpanded ? 'w-64' : 'w-20'}
        `}
      >
        {/* Cabecera del Sidebar */}
        <div className={`flex items-center h-16 border-b border-gray-100 transition-all duration-300 px-4 ${isSidebarExpanded ? 'justify-between' : 'justify-center'}`}>
          <div className="flex items-center overflow-hidden h-8">
            <img 
              src="/logo.png" 
              alt="Magnus Compras" 
              className={`h-8 object-cover object-left transition-all duration-300 ease-in-out ${isSidebarExpanded ? 'w-32' : 'w-8'}`} 
            />
          </div>
          
          <button 
            onClick={() => setIsMobileOpen(false)} 
            className="p-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 lg:hidden transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>
        
        {/* Navegación - Ajustada para transiciones fluidas */}
        <nav className="flex-1 py-4 space-y-1.5 overflow-y-auto overflow-x-hidden flex flex-col w-full px-3">
          {navigation.map((item) => {
            const isActive = location.pathname === item.href;
            return (
              <Link
                key={item.name}
                to={item.href}
                onClick={() => setIsMobileOpen(false)}
                title={!isSidebarExpanded ? item.name : undefined}
                /* Mantenemos un ancho fijo en el ítem y padding constante para que no "salte" al expandirse */
                className={`flex items-center h-11 px-3 transition-colors duration-200 rounded-lg group relative whitespace-nowrap overflow-hidden ${
                  isActive 
                    ? 'bg-[var(--color-magnus-50)] text-[var(--color-magnus-600)]' 
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <item.icon className={`h-5 w-5 shrink-0 transition-colors duration-200 ${
                  isActive ? 'text-[var(--color-magnus-500)]' : 'text-gray-400 group-hover:text-gray-600'
                }`} />
                
                {/* 
                  El secreto de la fluidez:
                  En lugar de usar 'w-auto' vs 'w-0', usamos 'max-w-[200px]' vs 'max-w-0'.
                  CSS puede animar el max-width perfectamente, logrando un deslizamiento suave.
                */}
                <span 
                  className={`font-medium text-sm transition-all duration-300 ease-in-out ${
                    isSidebarExpanded 
                      ? 'ml-3 opacity-100 max-w-[200px]' 
                      : 'ml-0 opacity-0 max-w-0'
                  }`}
                >
                  {item.name}
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                <span
                  className={`ml-auto inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold bg-red-500 text-white ${
                    !isSidebarExpanded ? 'hidden' : ''
                  }`}
                >
                  {item.badge}
                </span>
              )}
              </Link>
            );
          })}
        </nav>
        <div className="p-3 border-t border-gray-100">
       <button 
         onClick={logout}
         className={`flex items-center w-full px-3 py-2.5 text-sm font-medium rounded-lg text-red-600 hover:bg-red-50 transition-colors ${
           isSidebarExpanded ? 'justify-start' : 'justify-center'
         }`}
         title={!isSidebarExpanded ? 'Cerrar Sesión' : undefined}
       >
         <LogOut className="h-5 w-5 shrink-0" />
         <span className={`transition-all duration-300 overflow-hidden whitespace-nowrap ${
           isSidebarExpanded ? 'ml-3 opacity-100 w-auto' : 'ml-0 opacity-0 w-0'
         }`}>
           Cerrar Sesión
         </span>
       </button>
     </div>
      </aside>

      {/* Contenedor Principal */}
      <div 
        className={`flex-1 flex flex-col min-w-0 h-screen overflow-hidden transition-all duration-300 ease-in-out
          ${isDesktopCollapsed ? 'lg:pl-20' : 'lg:pl-64'}
        `}
      >
        {/* Topbar */}
        <header className="bg-white border-b border-gray-200 h-16 flex items-center justify-between px-4 sm:px-6 lg:px-8 z-10 w-full shrink-0">
          <div className="flex items-center flex-1">
            {/* 
              Corrección del botón: 
              Quitamos el `focus:ring-2` y agregamos `active:bg-gray-200 outline-none`. 
              Esto hace que reaccione al clic, pero vuelva a la normalidad al soltar.
            */}
            <button 
              onClick={toggleSidebar} 
              className="p-1.5 -ml-1.5 mr-4 rounded-md text-gray-500 hover:bg-gray-100 active:bg-gray-200 transition-colors outline-none"
            >
              <Menu className="h-6 w-6" />
            </button>
            <div className="max-w-md w-full relative hidden sm:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input 
                type="text" 
                placeholder="Buscar productos, órdenes o clientes..." 
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-magnus-500)] focus:bg-white transition-all"
              />
            </div>
          </div>
          <div className="flex items-center gap-4">
            
            <div className="h-8 w-px bg-gray-200 mx-2 hidden sm:block"></div>
            <div className="flex items-center gap-3 cursor-pointer">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-semibold text-gray-700 leading-none">Administrador</p>
                <p className="text-xs text-gray-500 mt-1">Super Admin</p>
              </div>
              <div className="h-9 w-9 rounded-full bg-[var(--color-magnus-100)] flex items-center justify-center text-[var(--color-magnus-600)] font-bold border border-[var(--color-magnus-50)] shrink-0">
                A
              </div>
            </div>
          </div>
        </header>

        {/* Área donde se renderiza la página activa */}
        <main className="flex-1 overflow-auto p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}