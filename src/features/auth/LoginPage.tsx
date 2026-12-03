import React, { useState } from 'react';
import { Mail, Lock, LogIn, AlertCircle, Loader2, Eye, EyeOff } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { api } from '../../config/api';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Nuevo estado para controlar la visibilidad de la contraseña
  const [showPassword, setShowPassword] = useState(false);
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const navigate = useNavigate();
  const setToken = useAuthStore((state) => state.setTokens);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const formData = new URLSearchParams();
      formData.append('username', email); 
      formData.append('password', password);

      const response = await api.post('/auth/login', formData, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        }
      });

      if (response.data && response.data.access_token) {
        const { access_token, refresh_token } = response.data;
        setToken(access_token, refresh_token);
        navigate('/dashboard');
      } else {
        setError(response.data.detail || response.data.message || 'El servidor no devolvió un token válido');
      }

    } catch (err: any) {
      if (!err.response) {
        setError('Error de Red o CORS. Revisa la conexión con el servidor.');
      } else if (err.response.status === 401 || err.response.status === 400) {
        setError(err.response.data.detail || 'Credenciales incorrectas');
      } else {
        setError('Error del servidor al intentar iniciar sesión.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex w-full bg-gray-50">
      
      {/* Sección Izquierda: Formulario de Login */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center items-center px-8 sm:px-16 lg:px-24">
        <div className="w-full max-w-md">
          {/* Logo y Encabezado */}
          <div className="text-center mb-10">
            <div className="flex justify-center mb-6">
              <img 
                src="/logo.png" 
                alt="Magnus Compras Logo" 
                className="h-16 object-contain"
              />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 tracking-tight">
              Bienvenido de nuevo
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Ingresa tus credenciales para acceder al sistema de gestión.
            </p>
          </div>

          {/* Mostrar Alerta de Error */}
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center gap-3 text-sm">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {/* Formulario */}
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              {/* Input Email */}
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                  Correo Electrónico
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Mail className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-[var(--color-magnus-500)] focus:border-[var(--color-magnus-500)] outline-none transition-all text-sm"
                    placeholder="admin@magnuscompras.com"
                  />
                </div>
              </div>

              {/* Input Contraseña */}
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                  Contraseña
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    id="password"
                    // Cambiamos dinámicamente el tipo de input basado en el estado
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    // Aumentamos el padding derecho (pr-10) para que el texto no se superponga con el ícono
                    className="block w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-[var(--color-magnus-500)] focus:border-[var(--color-magnus-500)] outline-none transition-all text-sm"
                    placeholder="••••••••"
                  />
                  {/* Botón para alternar visibilidad */}
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors focus:outline-none"
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Acción de enviar */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex justify-center items-center gap-2 py-2.5 px-4 border border-transparent rounded-lg shadow-md text-sm font-medium text-white bg-[var(--color-magnus-600)] hover:bg-[var(--color-magnus-900)] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[var(--color-magnus-500)] transition-colors disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verificando...
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  Ingresar al Sistema
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Sección Derecha: Decorativa (Solo visible en pantallas grandes) */}
      <div className="hidden lg:flex w-1/2 bg-gray-900 relative items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-gray-900 via-gray-800 to-[var(--color-magnus-900)] opacity-90" />
        <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(255,255,255,0.05) 1px, transparent 0)', backgroundSize: '24px 24px' }} />
        <div className="relative z-10 w-full max-w-lg px-10">
          <h2 className="text-4xl font-extrabold text-white tracking-tight mb-4">
            Potencia y Control
          </h2>
          <p className="text-lg text-gray-300 mb-8 leading-relaxed">
            Gestión avanzada de inventario para hardware de alto rendimiento. Controla el stock de componentes, gráficas de última generación, monitores OLED y periféricos al instante.
          </p>
          <div className="flex gap-4">
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/10">
              <p className="text-2xl font-bold text-white mb-1">100%</p>
              <p className="text-sm text-gray-400">Trazabilidad en tiempo real</p>
            </div>
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/10">
              <p className="text-2xl font-bold text-white mb-1">+2k</p>
              <p className="text-sm text-gray-400">SKUs gestionados</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}