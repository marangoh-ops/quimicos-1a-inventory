# INVETQUIM QR
## Sistema Inteligente de Gestión de Inventarios para Microempresas Químicas

**Estudiante:** Mauricio Arango Henao

---

## 🎯 CARACTERÍSTICAS PRINCIPALES

✅ **UI/UX Profesional** - Diseño moderno y atractivo  
✅ **Gestión de Stock** - Control completo de inventario  
✅ **Código QR Inteligente** - Generación y escaneo por producto  
✅ **Búsqueda y Filtros** - Encuentra productos rápidamente  
✅ **Exportación Excel** - Descarga tu inventario en CSV  
✅ **Categorías** - Organiza productos por tipo  
✅ **Alertas Visuales** - Stock bajo y vencimientos  
✅ **Movimientos** - Historial de entradas y salidas  
✅ **Responsive** - Funciona en desktop y móvil  

---

## 🚀 INICIO RÁPIDO

### Requisitos
- Node.js instalado

### Instalación
```bash
cd C:\Users\Acer\Desktop\quimicos-1a-inventory
npm install
```

### Ejecutar
```bash
npm start
```

Abre tu navegador en: **http://localhost:3000**

---

## 📱 PANTALLAS

| Pantalla | Descripción |
|----------|-------------|
| 📊 Dashboard | Resumen, estadísticas y alertas |
| 📦 Productos | Lista completa con filtros |
| ➕ Agregar | Formulario para nuevos productos |
| 📷 Escanear QR | Lee códigos QR con la cámara |
| 📋 Movimientos | Historial de entradas/salidas |

---

## 🏷️ CAMPOS DE PRODUCTO

- Nombre
- Categoría (Ácidos, Bases, Solventes, Sales, Reactivos, Otros)
- Proveedor
- Precio unitario
- Cantidad
- Stock mínimo
- Ubicación (almacén, estante)
- Fecha de vencimiento

---

## 🎨 ESTADOS DE STOCK

| Estado | Color | Significado |
|--------|-------|-------------|
| 🟢 Suficiente | Verde | Cantidad > Stock mínimo |
| 🟡 Bajo | Amarillo | Cantidad = Stock mínimo |
| 🔴 Crítico | Rojo | Cantidad < Stock mínimo |

---

## 📤 EXPORTACIÓN

El botón **"Exportar Excel"** genera un archivo CSV con todos los productos para que puedas abrirlo en Excel.

---

## 📂 ESTRUCTURA DEL PROYECTO

```
quimicos-1a-inventory/
├── backend/
│   └── server.js          # Servidor Node.js
├── frontend/
│   ├── index.html         # Página principal
│   ├── styles.css         # Estilos CSS
│   └── app.js             # Lógica JavaScript
├── database/
│   └── inventario.db      # Base de datos SQLite
├── package.json
└── README.md
```

---

## 💡 TECNOLOGÍAS USADAS

| Componente | Tecnología |
|------------|------------|
| Frontend | HTML5, CSS3, JavaScript |
| Backend | Node.js, Express |
| Base de datos | SQLite |
| QR Generator | qrcode.js |
| QR Scanner | html5-qrcode |

---

**Desarrollado para QUÍMICOS 1A** 🧪