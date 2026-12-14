// Mantén los id únicos y estables para conservar los carritos guardados.
// Las rutas de imagen y video son relativas a index.html.
// video es opcional. Usa un archivo MP4/WebM o un enlace HTTPS de inserción.
const PRODUCTOS = [
  {
    id: "toldo-plegable",
    nombre: "Toldo plegable 3x3",
    categoria: "Hogar",
    precio: 120.00,
    precioMayor: 100.00,
    imagen: "img/toldoPlegable.webp",
    video: "img/video-toldoPlegable.mp4",
    descripcion: "Toldo plegable de 3 x 3 m, fácil de armar y transportar. Ideal para ferias, eventos, playa o patio.",
    nuevo: true
  },
  {
    id: "organizador",
    nombre: "Organizador multiuso",
    categoria: "Hogar",
    precio: 39.90,
    precioMayor: 32.00,
    imagen: "img/organizadorMultiuso.webp",
    descripcion: "Organiza accesorios, artículos de escritorio o productos de limpieza en una sola canasta con asas.",
    nuevo: true
  },
  {
    id: "lampara",
    nombre: "Lámpara LED de mesa",
    categoria: "Hogar",
    precio: 59.90,
    precioMayor: 49.00,
    imagen: "img/lampara.webp",
    descripcion: "Lámpara compacta para el velador o escritorio, con luz cálida y alimentación USB.",
    nuevo: false
  },
  {
    id: "difusor",
    nombre: "Difusor de aromas",
    categoria: "Hogar",
    precio: 69.90,
    precioMayor: 58.00,
    imagen: "img/difusor.jpg",
    descripcion: "Difusor compacto para acompañar tu rutina en casa con una bruma ligera.",
    nuevo: true
  },
  {
    id: "gancho",
    nombre: "Ganchos adhesivos (4 piezas)",
    categoria: "Hogar",
    precio: 16.90,
    precioMayor: 12.00,
    imagen: "img/gancho.webp",
    descripcion: "Coloca accesorios livianos en superficies lisas. El paquete incluye cuatro ganchos.",
    nuevo: false
  },
  {
    id: "picador",
    nombre: "Picador manual",
    categoria: "Cocina",
    precio: 34.90,
    precioMayor: 28.00,
    imagen: "img/picador.jpg",
    descripcion: "Pica verduras, frutas o hierbas tirando del cordón. El recipiente permite ver el contenido.",
    nuevo: false
  },
  {
    id: "dispensador",
    nombre: "Dispensador de aceite",
    categoria: "Cocina",
    precio: 27.90,
    precioMayor: 22.00,
    imagen: "img/dispensadorAceite.jpg",
    descripcion: "Botella con boquilla para controlar la cantidad de aceite al preparar ensaladas y otras comidas.",
    nuevo: true
  },
  {
    id: "contenedores",
    nombre: "Set de contenedores",
    categoria: "Cocina",
    precio: 49.90,
    precioMayor: 41.00,
    imagen: "img/contenedores.webp",
    descripcion: "Recipientes apilables con tapa para organizar ingredientes secos en la despensa.",
    nuevo: false
  },
  {
    id: "soporte",
    nombre: "Soporte plegable para celular",
    categoria: "Tecnología",
    precio: 24.90,
    precioMayor: 19.00,
    imagen: "img/soporte.jpg",
    descripcion: "Soporte ajustable para videollamadas, grabaciones o lectura en el escritorio.",
    nuevo: false
  },
  {
    id: "audifonos",
    nombre: "Audífonos inalámbricos",
    categoria: "Tecnología",
    precio: 79.90,
    precioMayor: 65.00,
    imagen: "img/audifonos.jpg",
    descripcion: "Audífonos Bluetooth compactos con estuche de carga para escuchar música o atender llamadas.",
    nuevo: true
  },
  {
    id: "luz",
    nombre: "Luz LED con sensor",
    categoria: "Tecnología",
    precio: 44.90,
    precioMayor: 36.00,
    imagen: "img/luz.webp",
    descripcion: "Luz compacta con sensor de movimiento para iluminar el clóset o pasillo.",
    nuevo: false
  },
  {
    id: "cepillo",
    nombre: "Cepillo masajeador capilar",
    categoria: "Cuidado personal",
    precio: 19.90,
    precioMayor: 15.00,
    imagen: "img/cepillo.jpg",
    descripcion: "Cepillo de silicona con agarre cómodo para usar durante el lavado del cabello.",
    nuevo: true
  },
  {
    id: "neceser",
    nombre: "Neceser de viaje",
    categoria: "Cuidado personal",
    precio: 32.90,
    precioMayor: 26.00,
    imagen: "img/neceser.jpg",
    descripcion: "Estuche con cierre para llevar artículos de cuidado personal y accesorios pequeños.",
    nuevo: false
  }
];
