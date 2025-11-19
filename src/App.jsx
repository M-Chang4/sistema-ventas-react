import React, { useState, useEffect } from 'react';
import { Plus, ShoppingCart, Package, TrendingUp, Edit2, Trash2, DollarSign, RefreshCw, Users } from 'lucide-react';

export default function App() {
  // Simple storage shim: if window.storage exists (like in some environments), use it.
  // Otherwise fallback to localStorage with a similar async interface.
  if (!window.storage) {
    window.storage = {
      async get(key, parseJson = false) {
        try {
          const v = localStorage.getItem(key);
          if (v === null) return null;
          return { value: v };
        } catch (e) {
          return null;
        }
      },
      async set(key, value, asShared = false) {
        try {
          // value may already be a string
          localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
          return true;
        } catch (e) {
          console.error('storage.set error', e);
          throw e;
        }
      }
    };
  }

  const [productos, setProductos] = useState([]);
  const [ventas, setVentas] = useState([]);
  const [vistaActual, setVistaActual] = useState('productos');
  const [mostrarFormProducto, setMostrarFormProducto] = useState(false);
  const [productoEditando, setProductoEditando] = useState(null);
  const [carrito, setCarrito] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [sincronizando, setSincronizando] = useState(false);
  const [usuario, setUsuario] = useState('');
  const [mostrarConfigUsuario, setMostrarConfigUsuario] = useState(false);

  const [formProducto, setFormProducto] = useState({
    nombre: '',
    precio: '',
    stock: '',
    categoria: ''
  });

  // Cargar datos compartidos al iniciar
  useEffect(() => {
    cargarDatosCompartidos();
    cargarUsuario();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-sincronización cada 5 segundos
  useEffect(() => {
    const intervalo = setInterval(() => {
      cargarDatosCompartidos(true);
    }, 5000);
    return () => clearInterval(intervalo);
  }, []);

  const cargarUsuario = async () => {
    try {
      const result = await window.storage.get('usuario-actual', false);
      if (result && result.value) {
        setUsuario(result.value);
      } else {
        setMostrarConfigUsuario(true);
      }
    } catch (error) {
      setMostrarConfigUsuario(true);
    }
  };

  const guardarUsuario = async (nombreUsuario) => {
    if (!nombreUsuario.trim()) {
      alert('Por favor ingresa tu nombre');
      return;
    }
    try {
      await window.storage.set('usuario-actual', nombreUsuario.trim(), false);
      setUsuario(nombreUsuario.trim());
      setMostrarConfigUsuario(false);
    } catch (error) {
      console.error('Error al guardar usuario:', error);
    }
  };

  const cargarDatosCompartidos = async (silencioso = false) => {
    if (!silencioso) setCargando(true);
    else setSincronizando(true);

    try {
      const resultProductos = await window.storage.get('productos-compartidos', true);
      const resultVentas = await window.storage.get('ventas-compartidas', true);

      if (resultProductos && resultProductos.value) {
        try {
          setProductos(JSON.parse(resultProductos.value));
        } catch (e) {
          setProductos([]);
        }
      }
      if (resultVentas && resultVentas.value) {
        try {
          setVentas(JSON.parse(resultVentas.value));
        } catch (e) {
          setVentas([]);
        }
      }
    } catch (error) {
      console.log('Iniciando base de datos nueva');
    } finally {
      setCargando(false);
      setSincronizando(false);
    }
  };

  const guardarProductosCompartidos = async (nuevosProductos) => {
    try {
      await window.storage.set('productos-compartidos', JSON.stringify(nuevosProductos), true);
      setProductos(nuevosProductos);
    } catch (error) {
      alert('Error al guardar. Por favor intenta de nuevo.');
      console.error('Error al guardar productos:', error);
    }
  };

  const guardarVentasCompartidas = async (nuevasVentas) => {
    try {
      await window.storage.set('ventas-compartidas', JSON.stringify(nuevasVentas), true);
      setVentas(nuevasVentas);
    } catch (error) {
      alert('Error al guardar venta. Por favor intenta de nuevo.');
      console.error('Error al guardar ventas:', error);
    }
  };

  const agregarProducto = async () => {
    if (!formProducto.nombre || !formProducto.precio || !formProducto.stock) {
      alert('Por favor completa todos los campos obligatorios');
      return;
    }

    const nuevoProducto = {
      id: productoEditando?.id || Date.now(),
      nombre: formProducto.nombre,
      precio: parseFloat(formProducto.precio),
      stock: parseInt(formProducto.stock),
      categoria: formProducto.categoria || 'General',
      ultimaModificacion: new Date().toISOString(),
      modificadoPor: usuario
    };

    let productosActualizados;
    if (productoEditando) {
      productosActualizados = productos.map(p => p.id === productoEditando.id ? nuevoProducto : p);
    } else {
      productosActualizados = [...productos, nuevoProducto];
    }

    await guardarProductosCompartidos(productosActualizados);

    setFormProducto({ nombre: '', precio: '', stock: '', categoria: '' });
    setMostrarFormProducto(false);
    setProductoEditando(null);
  };

  const eliminarProducto = async (id) => {
    if (window.confirm('¿Estás seguro de eliminar este producto?')) {
      const productosActualizados = productos.filter(p => p.id !== id);
      await guardarProductosCompartidos(productosActualizados);
    }
  };

  const editarProducto = (producto) => {
    setProductoEditando(producto);
    setFormProducto({
      nombre: producto.nombre,
      precio: producto.precio.toString(),
      stock: producto.stock.toString(),
      categoria: producto.categoria
    });
    setMostrarFormProducto(true);
  };

  const agregarAlCarrito = (producto) => {
    if (producto.stock <= 0) {
      alert('Producto sin stock disponible');
      return;
    }

    const itemExistente = carrito.find(item => item.id === producto.id);
    if (itemExistente) {
      if (itemExistente.cantidad >= producto.stock) {
        alert('No hay suficiente stock disponible');
        return;
      }
      setCarrito(carrito.map(item => 
        item.id === producto.id 
          ? { ...item, cantidad: item.cantidad + 1 }
          : item
      ));
    } else {
      setCarrito([...carrito, { ...producto, cantidad: 1 }]);
    }
  };

  const modificarCantidadCarrito = (id, nuevaCantidad) => {
    if (nuevaCantidad <= 0) {
      setCarrito(carrito.filter(item => item.id !== id));
      return;
    }

    const producto = productos.find(p => p.id === id);
    if (nuevaCantidad > producto.stock) {
      alert('No hay suficiente stock disponible');
      return;
    }

    setCarrito(carrito.map(item => 
      item.id === id ? { ...item, cantidad: nuevaCantidad } : item
    ));
  };

  const finalizarVenta = async () => {
    if (carrito.length === 0) {
      alert('El carrito está vacío');
      return;
    }

    const total = carrito.reduce((sum, item) => sum + (item.precio * item.cantidad), 0);

    const nuevaVenta = {
      id: Date.now(),
      fecha: new Date().toLocaleString(),
      items: carrito,
      total: total,
      vendedor: usuario
    };

    // Actualizar ventas
    const ventasActualizadas = [...ventas, nuevaVenta];
    await guardarVentasCompartidas(ventasActualizadas);

    // Actualizar stock de productos
    const productosActualizados = productos.map(producto => {
      const itemVendido = carrito.find(item => item.id === producto.id);
      if (itemVendido) {
        return { 
          ...producto, 
          stock: producto.stock - itemVendido.cantidad,
          ultimaModificacion: new Date().toISOString(),
          modificadoPor: usuario
        };
      }
      return producto;
    });

    await guardarProductosCompartidos(productosActualizados);
    setCarrito([]);
    alert('¡Venta registrada exitosamente!');
  };

  const totalCarrito = carrito.reduce((sum, item) => sum + (item.precio * item.cantidad), 0);
  const totalVentas = ventas.reduce((sum, venta) => sum + venta.total, 0);

  if (mostrarConfigUsuario) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-2xl p-8 max-w-md w-full">
          <div className="text-center mb-6">
            <Users className="w-16 h-16 text-indigo-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-800">Bienvenido al Sistema</h2>
            <p className="text-gray-600 mt-2">Por favor identifícate para continuar</p>
          </div>
          <input
            type="text"
            placeholder="Ingresa tu nombre"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent mb-4"
            onKeyPress={(e) => {
              if (e.key === 'Enter') {
                guardarUsuario(e.target.value);
              }
            }}
          />
          <button
            onClick={(e) => {
              const input = e.target.previousSibling;
              guardarUsuario(input.value);
            }}
            className="w-full bg-indigo-600 text-white py-3 rounded-lg hover:bg-indigo-700 transition font-semibold"
          >
            Continuar
          </button>
        </div>
      </div>
    );
  }

  if (cargando) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="w-16 h-16 text-indigo-600 animate-spin mx-auto mb-4" />
          <p className="text-xl text-gray-700">Cargando datos compartidos...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto p-4 max-w-7xl">
        <header className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold text-indigo-900 flex items-center gap-3">
              <ShoppingCart className="w-8 h-8" />
              Sistema de Ventas Compartido
            </h1>
            <div className="flex items-center gap-4">
              {sincronizando && (
                <div className="flex items-center gap-2 text-gray-600">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span className="text-sm">Sincronizando...</span>
                </div>
              )}
              <div className="flex items-center gap-2 bg-indigo-100 px-4 py-2 rounded-lg">
                <Users className="w-5 h-5 text-indigo-600" />
                <span className="font-semibold text-indigo-900">{usuario}</span>
              </div>
              <button
                onClick={() => cargarDatosCompartidos()}
                className="p-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
                title="Actualizar datos"
              >
                <RefreshCw className="w-5 h-5" />
              </button>
            </div>
          </div>
          <div className="mt-4 bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <p className="text-sm text-yellow-800 flex items-center gap-2">
              <span className="font-semibold">⚡ Sistema en tiempo real:</span>
              Los cambios se sincronizan automáticamente entre todos los usuarios cada 5 segundos
            </p>
          </div>
        </header>

        <div className="flex gap-3 mb-6">
          <button
            onClick={() => setVistaActual('productos')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition ${
              vistaActual === 'productos'
                ? 'bg-indigo-600 text-white shadow-lg'
                : 'bg-white text-indigo-600 hover:bg-indigo-50'
            }`}
          >
            <Package className="w-5 h-5" />
            Productos
          </button>
          <button
            onClick={() => setVistaActual('ventas')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition ${
              vistaActual === 'ventas'
                ? 'bg-indigo-600 text-white shadow-lg'
                : 'bg-white text-indigo-600 hover:bg-indigo-50'
            }`}
          >
            <DollarSign className="w-5 h-5" />
            Realizar Venta
          </button>
          <button
            onClick={() => setVistaActual('reportes')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition ${
              vistaActual === 'reportes'
                ? 'bg-indigo-600 text-white shadow-lg'
                : 'bg-white text-indigo-600 hover:bg-indigo-50'
            }`}
          >
            <TrendingUp className="w-5 h-5" />
            Reportes
          </button>
        </div>

        {vistaActual === 'productos' && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-lg p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold text-gray-800">Inventario de Productos</h2>
                <button
                  onClick={() => {
                    setMostrarFormProducto(!mostrarFormProducto);
                    setProductoEditando(null);
                    setFormProducto({ nombre: '', precio: '', stock: '', categoria: '' });
                  }}
                  className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition"
                >
                  <Plus className="w-5 h-5" />
                  Agregar Producto
                </button>
              </div>

              {mostrarFormProducto && (
                <div className="bg-indigo-50 p-6 rounded-lg mb-6 border-2 border-indigo-200">
                  <h3 className="text-lg font-semibold mb-4 text-indigo-900">
                    {productoEditando ? 'Editar Producto' : 'Nuevo Producto'}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input
                      type="text"
                      placeholder="Nombre del producto"
                      value={formProducto.nombre}
                      onChange={(e) => setFormProducto({ ...formProducto, nombre: e.target.value })}
                      className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    />
                    <input
                      type="number"
                      placeholder="Precio"
                      value={formProducto.precio}
                      onChange={(e) => setFormProducto({ ...formProducto, precio: e.target.value })}
                      className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    />
                    <input
                      type="number"
                      placeholder="Stock"
                      value={formProducto.stock}
                      onChange={(e) => setFormProducto({ ...formProducto, stock: e.target.value })}
                      className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    />
                    <input
                      type="text"
                      placeholder="Categoría"
                      value={formProducto.categoria}
                      onChange={(e) => setFormProducto({ ...formProducto, categoria: e.target.value })}
                      className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    />
                  </div>
                  <div className="flex gap-3 mt-4">
                    <button
                      onClick={agregarProducto}
                      className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition"
                    >
                      {productoEditando ? 'Actualizar' : 'Guardar'}
                    </button>
                    <button
                      onClick={() => {
                        setMostrarFormProducto(false);
                        setProductoEditando(null);
                        setFormProducto({ nombre: '', precio: '', stock: '', categoria: '' });
                      }}
                      className="bg-gray-400 text-white px-6 py-2 rounded-lg hover:bg-gray-500 transition"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-indigo-100 text-indigo-900">
                      <th className="px-4 py-3 text-left rounded-tl-lg">Nombre</th>
                      <th className="px-4 py-3 text-left">Categoría</th>
                      <th className="px-4 py-3 text-right">Precio</th>
                      <th className="px-4 py-3 text-right">Stock</th>
                      <th className="px-4 py-3 text-left">Última Modificación</th>
                      <th className="px-4 py-3 text-center rounded-tr-lg">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {productos.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="text-center py-8 text-gray-500">
                          No hay productos registrados
                        </td>
                      </tr>
                    ) : (
                      productos.map((producto) => (
                        <tr key={producto.id} className="border-b hover:bg-gray-50">
                          <td className="px-4 py-3 font-medium">{producto.nombre}</td>
                          <td className="px-4 py-3 text-gray-600">{producto.categoria}</td>
                          <td className="px-4 py-3 text-right font-semibold text-green-600">
                            ${producto.precio.toFixed(2)}
                          </td>
                          <td className={`px-4 py-3 text-right font-semibold ${
                            producto.stock <= 5 ? 'text-red-600' : 'text-gray-800'
                          }`}>
                            {producto.stock}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-500">
                            {producto.modificadoPor && (
                              <div>
                                <div>{producto.modificadoPor}</div>
                                {producto.ultimaModificacion && (
                                  <div className="text-xs">
                                    {new Date(producto.ultimaModificacion).toLocaleString()}
                                  </div>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex justify-center gap-2">
                              <button
                                onClick={() => editarProducto(producto)}
                                className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => eliminarProducto(producto.id)}
                                className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {vistaActual === 'ventas' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-2xl font-bold text-gray-800 mb-4">Productos Disponibles</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {productos.filter(p => p.stock > 0).length === 0 ? (
                  <p className="col-span-2 text-center text-gray-500 py-8">No hay productos con stock disponible</p>
                ) : (
                  productos.filter(p => p.stock > 0).map((producto) => (
                    <div
                      key={producto.id}
                      className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition"
                    >
                      <h3 className="font-bold text-lg text-gray-800">{producto.nombre}</h3>
                      <p className="text-sm text-gray-600">{producto.categoria}</p>
                      <div className="flex justify-between items-center mt-3">
                        <span className="text-2xl font-bold text-green-600">
                          ${producto.precio.toFixed(2)}
                        </span>
                        <span className={`text-sm font-semibold px-2 py-1 rounded ${
                          producto.stock <= 5 ? 'bg-red-100 text-red-700' : 
                          producto.stock <= 10 ? 'bg-yellow-100 text-yellow-700' : 
                          'bg-green-100 text-green-700'
                        }`}>
                          Stock: {producto.stock}
                          {carrito.find(item => item.id === producto.id) && 
                            ` (${producto.stock - carrito.find(item => item.id === producto.id).cantidad} disponibles)`
                          }
                        </span>
                      </div>
                      <button
                        onClick={() => agregarAlCarrito(producto)}
                        disabled={producto.stock === 0}
                        className={`w-full mt-3 py-2 rounded-lg transition font-semibold ${
                          producto.stock === 0 
                            ? 'bg-gray-300 text-gray-500 cursor-not-allowed' 
                            : 'bg-indigo-600 text-white hover:bg-indigo-700'
                        }`}
                      >
                        {producto.stock === 0 ? 'Sin Stock' : 'Agregar al Carrito'}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-2xl font-bold text-gray-800 mb-4">Carrito de Venta</h2>
              {carrito.length === 0 ? (
                <p className="text-center text-gray-500 py-8">El carrito está vacío</p>
              ) : (
                <>
                  <div className="space-y-3 mb-4">
                    {carrito.map((item) => (
                      <div key={item.id} className="border-b pb-3">
                        <div className="flex justify-between items-start mb-2">
                          <span className="font-medium">{item.nombre}</span>
                          <button
                            onClick={() => modificarCantidadCarrito(item.id, 0)}
                            className="text-red-600 hover:text-red-800"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => modificarCantidadCarrito(item.id, item.cantidad - 1)}
                              className="w-8 h-8 bg-gray-200 rounded hover:bg-gray-300"
                            >
                              -
                            </button>
                            <span className="w-8 text-center font-semibold">{item.cantidad}</span>
                            <button
                              onClick={() => modificarCantidadCarrito(item.id, item.cantidad + 1)}
                              className="w-8 h-8 bg-gray-200 rounded hover:bg-gray-300"
                            >
                              +
                            </button>
                          </div>
                          <span className="font-bold text-green-600">
                            ${(item.precio * item.cantidad).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="border-t pt-4">
                    <div className="flex justify-between items-center mb-4">
                      <span className="text-xl font-bold">Total:</span>
                      <span className="text-2xl font-bold text-green-600">
                        ${totalCarrito.toFixed(2)}
                      </span>
                    </div>
                    <button
                      onClick={finalizarVenta}
                      className="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 transition font-semibold"
                    >
                      Finalizar Venta
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {vistaActual === 'reportes' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white rounded-lg shadow-lg p-6">
                <h3 className="text-lg font-semibold text-gray-600 mb-2">Total Ventas</h3>
                <p className="text-3xl font-bold text-green-600">${totalVentas.toFixed(2)}</p>
              </div>
              <div className="bg-white rounded-lg shadow-lg p-6">
                <h3 className="text-lg font-semibold text-gray-600 mb-2">Ventas Realizadas</h3>
                <p className="text-3xl font-bold text-indigo-600">{ventas.length}</p>
              </div>
              <div className="bg-white rounded-lg shadow-lg p-6">
                <h3 className="text-lg font-semibold text-gray-600 mb-2">Productos en Stock</h3>
                <p className="text-3xl font-bold text-blue-600">{productos.length}</p>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-2xl font-bold text-gray-800 mb-4">Historial de Ventas</h2>
              <div className="space-y-4">
                {ventas.length === 0 ? (
                  <p className="text-center text-gray-500 py-8">No hay ventas registradas</p>
                ) : (
                  ventas.slice().reverse().map((venta) => (
                    <div key={venta.id} className="border rounded-lg p-4 hover:shadow-md transition">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <p className="font-semibold text-gray-800">Venta #{venta.id}</p>
                          <p className="text-sm text-gray-600">{venta.fecha}</p>
                          {venta.vendedor && (
                            <p className="text-sm text-indigo-600 font-medium">
                              Vendedor: {venta.vendedor}
                            </p>
                          )}
                        </div>
                        <span className="text-xl font-bold text-green-600">
                          ${venta.total.toFixed(2)}
                        </span>
                      </div>
                      <div className="space-y-1">
                        {venta.items.map((item, idx) => (
                          <div key={idx} className="text-sm text-gray-600 flex justify-between">
                            <span>{item.nombre} x {item.cantidad}</span>
                            <span>${(item.precio * item.cantidad).toFixed(2)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
