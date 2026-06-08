const API_URL = '/api';
let html5QrCode = null;
let productoEscaneado = null;
let productoQR = null;
let searchTimeout = null;
let filterState = { categoria: 'todas', estado: 'todos' };

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  setupNavigation();
  setupForms();
  loadDashboard();
  loadCategorias();
  loadMovimientos();
});

function showLoader(msg) {
  document.getElementById('loaderOverlay').classList.add('active');
  document.querySelector('.loader-text').textContent = msg || 'Cargando...';
}

function hideLoader() {
  document.getElementById('loaderOverlay').classList.remove('active');
}

function toast({ title, message, type }) {
  const container = document.getElementById('toastContainer');
  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `
    <span class="toast-icon">${icons[type] || 'ℹ️'}</span>
    <div class="toast-content">
      <div class="toast-title">${title}</div>
      ${message ? `<div class="toast-message">${message}</div>` : ''}
    </div>`;
  container.appendChild(el);
  setTimeout(() => {
    el.classList.add('toast-out');
    setTimeout(() => el.remove(), 300);
  }, 4000);
}

function toggleMobile() {
  document.getElementById('appContainer').classList.toggle('mobile-open');
}

function initTheme() {
  const saved = localStorage.getItem('invetquim-theme');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = saved ? saved === 'dark' : prefersDark;
  const toggle = document.getElementById('themeToggle');
  toggle.checked = !isDark;
  document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');

  toggle.addEventListener('change', () => {
    const theme = toggle.checked ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('invetquim-theme', theme);
  });
}

function setupNavigation() {
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
      const page = item.dataset.page;
      showPage(page);
      document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
      item.classList.add('active');
      document.getElementById('appContainer').classList.remove('mobile-open');
      if (page === 'escanear') iniciarEscaner();
      else detenerEscaner();
    });
  });
}

function showPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(pageId).classList.add('active');
  document.getElementById('pageTitle').innerHTML = `<h1>${getPageIcon(pageId)} ${getPageTitle(pageId)}</h1>`;
}

function getPageIcon(page) {
  const icons = { dashboard: '📊', productos: '🧪', agregar: '➕', escanear: '📷', movimientos: '📋' };
  return icons[page] || '📋';
}

function getPageTitle(page) {
  const titles = {
    dashboard: 'Dashboard Químico',
    productos: 'Inventario de Productos',
    agregar: 'Agregar Producto',
    escanear: 'Escanear QR',
    movimientos: 'Movimientos'
  };
  return titles[page] || page;
}

function setupForms() {
  document.getElementById('formAgregar').addEventListener('submit', async (e) => {
    e.preventDefault();
    showLoader('Guardando producto...');
    const data = {
      nombre: document.getElementById('nombre').value,
      categoria: document.getElementById('categoria').value,
      proveedor: document.getElementById('proveedor').value,
      precio: parseFloat(document.getElementById('precio').value) || 0,
      cantidad: parseInt(document.getElementById('cantidad').value) || 0,
      stock_minimo: parseInt(document.getElementById('stock_minimo').value) || 5,
      ubicacion: document.getElementById('ubicacion').value,
      fecha_vencimiento: document.getElementById('fecha_vencimiento').value || null
    };
    try {
      const res = await fetch(`${API_URL}/productos`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
      });
      if (res.ok) {
        e.target.reset();
        toast({ title: 'Producto guardado', message: `${data.nombre} agregado exitosamente`, type: 'success' });
        showPage('productos');
        refreshAll();
      } else {
        const err = await res.json();
        toast({ title: 'Error', message: err.error || 'No se pudo guardar', type: 'error' });
      }
    } catch (err) {
      toast({ title: 'Error de conexión', message: err.message, type: 'error' });
    }
    hideLoader();
  });

  document.getElementById('formEditar').addEventListener('submit', async (e) => {
    e.preventDefault();
    showLoader('Actualizando producto...');
    const id = document.getElementById('editId').value;
    const data = {
      nombre: document.getElementById('editNombre').value,
      categoria: document.getElementById('editCategoria').value,
      proveedor: document.getElementById('editProveedor').value,
      precio: parseFloat(document.getElementById('editPrecio').value) || 0,
      cantidad: parseInt(document.getElementById('editCantidad').value) || 0,
      stock_minimo: parseInt(document.getElementById('editStockMinimo').value) || 5,
      ubicacion: document.getElementById('editUbicacion').value,
      fecha_vencimiento: document.getElementById('editVencimiento').value || null
    };
    try {
      const res = await fetch(`${API_URL}/productos/${id}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
      });
      if (res.ok) {
        cerrarModal('modalEditar');
        toast({ title: 'Producto actualizado', message: `Cambios guardados`, type: 'success' });
        refreshAll();
      }
    } catch (err) {
      toast({ title: 'Error', message: err.message, type: 'error' });
    }
    hideLoader();
  });

  document.getElementById('formMovimiento').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!productoEscaneado) return;
    showLoader('Registrando movimiento...');
    const cantidad = parseInt(document.getElementById('movimientoCantidad').value) || 1;
    const tipo = document.getElementById('movimientoTitulo').textContent.includes('Entrada') ? 'entrada' : 'salida';
    try {
      const res = await fetch(`${API_URL}/productos/${productoEscaneado.id}/movimiento`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tipo, cantidad })
      });
      if (res.ok) {
        productoEscaneado = await res.json();
        mostrarInfoScan(productoEscaneado);
        cerrarModal('modalMovimiento');
        toast({ title: tipo === 'entrada' ? 'Entrada registrada' : 'Salida registrada', message: `${cantidad} unidades`, type: 'success' });
        refreshAll();
      }
    } catch (err) {
      toast({ title: 'Error', message: err.message, type: 'error' });
    }
    hideLoader();
  });
}

function refreshAll() {
  loadDashboard();
  loadCategorias();
  loadMovimientos();
  if (document.getElementById('productos').classList.contains('active')) {
    filtrarProductos();
  }
}

async function loadDashboard() {
  try {
    const [productos, stats] = await Promise.all([
      fetch(`${API_URL}/productos`).then(r => r.json()),
      fetch(`${API_URL}/estadisticas`).then(r => r.json())
    ]);

    document.getElementById('statTotal').textContent = stats.total;
    document.getElementById('statBajo').textContent = stats.bajoStock;
    document.getElementById('statCritico').textContent = stats.critico;
    document.getElementById('statVencer').textContent = stats.porVencer;
    document.getElementById('statTotal').parentElement.previousElementSibling;

    document.getElementById('summaryStats').innerHTML = `
      <div class="summary-item"><span class="summary-label">📁 Categorías:</span><span class="summary-value">${stats.numCategorias}</span></div>
      <div class="summary-item"><span class="summary-label">💰 Valor Total:</span><span class="summary-value">$${Number(stats.valorTotal).toLocaleString('es-CO')}</span></div>
    `;

    renderCategoryChart(productos, stats);
    renderDonutChart(stats);
    generarAlertas(productos);
  } catch (err) {
    console.error(err);
  }
}

function renderCategoryChart(productos, stats) {
  const container = document.getElementById('categoryChart');
  const cats = stats.categorias || [];
  if (!cats.length) {
    container.innerHTML = '<div class="empty-state"><p>No hay datos</p></div>';
    return;
  }

  const colors = ['#0a5c8a', '#00b894', '#6c5ce7', '#e17055', '#fdcb6e', '#0984e3', '#a29bfe'];
  const counts = cats.map(c => productos.filter(p => p.categoria === c).length);
  const maxCount = Math.max(...counts, 1);

  container.innerHTML = cats.map((cat, i) => {
    const pct = (counts[i] / maxCount) * 100;
    const h = Math.max(4, pct);
    return `<div class="chart-bar-group">
      <div class="chart-bar" style="height:${h}%;background:linear-gradient(180deg,${colors[i % colors.length]},${colors[(i + 1) % colors.length]});"></div>
      <span class="chart-bar-label">${cat.split(' ')[0]}</span>
    </div>`;
  }).join('');
}

function renderDonutChart(stats) {
  const total = stats.total || 1;
  const healthy = total - stats.bajoStock - stats.critico;
  const pct = Math.round((healthy / total) * 100);
  const donut = document.getElementById('statusDonut');
  document.getElementById('donutCenter').innerHTML = `
    <span>${pct}%</span>
    <span>Saludable</span>`;

  const pctStr = (val) => (val / total) * 100;
  const segments = [];
  if (healthy > 0) segments.push({ pct: pctStr(healthy), color: '#00b894', label: 'Saludable', val: healthy });
  if (stats.bajoStock > 0) segments.push({ pct: pctStr(stats.bajoStock), color: '#fdcb6e', label: 'Stock Bajo', val: stats.bajoStock });
  if (stats.critico > 0) segments.push({ pct: pctStr(stats.critico), color: '#e17055', label: 'Crítico', val: stats.critico });

  if (segments.length) {
    const conicGrad = segments.map((s, i) => {
      const start = segments.slice(0, i).reduce((a, b) => a + b.pct, 0);
      return `${s.color} ${start}% ${start + s.pct}%`;
    }).join(', ');
    donut.style.background = `conic-gradient(${conicGrad})`;
  }

  document.getElementById('donutLegend').innerHTML = segments.map(s =>
    `<div class="legend-item"><span class="legend-dot" style="background:${s.color}"></span> ${s.label} (${s.val})</div>`
  ).join('');
}

function generarAlertas(productos) {
  const container = document.getElementById('alertasSection');
  container.innerHTML = '';
  const bajos = productos.filter(p => p.cantidad <= p.stock_minimo);
  const venciendo = productos.filter(p => {
    if (!p.fecha_vencimiento) return false;
    const dias = Math.ceil((new Date(p.fecha_vencimiento) - new Date()) / (1000 * 60 * 60 * 24));
    return dias <= 30 && dias >= 0;
  });

  if (!bajos.length && !venciendo.length) {
    container.innerHTML = '<div class="alerta-card info"><div class="alerta-icon">✅</div><div><strong>Todo en orden</strong><br><span>No hay alertas pendientes</span></div></div>';
    return;
  }

  bajos.forEach(p => {
    const isCritico = p.cantidad < p.stock_minimo;
    const diasText = p.fecha_vencimiento ? ` · Vence: ${formatDate(p.fecha_vencimiento)}` : '';
    container.innerHTML += `<div class="alerta-card ${isCritico ? 'danger' : 'warning'}">
      <div class="alerta-icon">${isCritico ? '🚨' : '⚠️'}</div>
      <div><strong>${p.nombre}</strong><br><span>Stock ${p.cantidad}/${p.stock_minimo}${diasText}</span></div>
    </div>`;
  });

  venciendo.forEach(p => {
    const dias = Math.ceil((new Date(p.fecha_vencimiento) - new Date()) / (1000 * 60 * 60 * 24));
    container.innerHTML += `<div class="alerta-card info">
      <div class="alerta-icon">⏰</div>
      <div><strong>${p.nombre}</strong><br><span>Vence en ${dias} día(s) - ${formatDate(p.fecha_vencimiento)}</span></div>
    </div>`;
  });
}

async function loadCategorias() {
  try {
    const cats = await fetch(`${API_URL}/categorias`).then(r => r.json());
    const chips = document.getElementById('filterChips');
    chips.innerHTML = '<span class="filter-chip active" data-filter="todas" onclick="setFilter(\'categoria\', \'todas\')">Todas</span>';
    cats.forEach(c => {
      chips.innerHTML += `<span class="filter-chip" data-filter="${c}" onclick="setFilter('categoria', '${c}')">${c}</span>`;
    });
  } catch (err) { console.error(err); }
}

function setFilter(type, value) {
  filterState[type] = value;
  document.querySelectorAll(`.filter-chips .filter-chip[data-${type}]`).forEach(chip => {
    const isActive = type === 'categoria'
      ? chip.dataset.filter === value
      : chip.dataset.estado === value;
    chip.classList.toggle('active', isActive);
  });
  document.querySelectorAll(`.filter-chips .filter-chip[data-filter]`).forEach(chip => {
    if (type === 'categoria') {
      chip.classList.toggle('active', chip.dataset.filter === value);
    }
  });
  filtrarProductos();
}

function onSearch() {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(filtrarProductos, 300);
}

async function loadMovimientos() {
  try {
    const movs = await fetch(`${API_URL}/movimientos`).then(r => r.json());
    const tbody = document.querySelector('#tablaMovimientos tbody');
    document.getElementById('movCount').textContent = `${movs.length} registro(s)`;
    tbody.innerHTML = movs.length
      ? movs.map(m => `<tr>
        <td>${formatDate(m.fecha)}</td>
        <td><strong>${m.producto_nombre || 'N/A'}</strong></td>
        <td><span class="estado-badge ${m.tipo === 'entrada' ? 'success' : 'danger'}">${m.tipo === 'entrada' ? '📥 Entrada' : '📤 Salida'}</span></td>
        <td>${m.cantidad}</td>
      </tr>`).join('')
      : '<tr><td colspan="4"><div class="empty-state"><div class="empty-icon">📋</div><h3>Sin movimientos</h3><p>Aún no hay movimientos registrados. Escanea un producto QR para comenzar.</p></div></td></tr>';
  } catch (err) { console.error(err); }
}

async function filtrarProductos() {
  const buscar = document.getElementById('buscarProducto').value;
  const categoria = filterState.categoria;
  const estado = filterState.estado === 'todos' ? '' : filterState.estado;

  try {
    const params = new URLSearchParams({ buscar, categoria, estado });
    const productos = await fetch(`${API_URL}/productos?${params}`).then(r => r.json());
    renderTablaProductos(productos);
  } catch (err) { console.error(err); }
}

function renderTablaProductos(productos) {
  const tbody = document.querySelector('#tablaProductos tbody');
  if (!productos.length) {
    tbody.innerHTML = '<tr><td colspan="9"><div class="empty-state"><div class="empty-icon">🔬</div><h3>No hay productos</h3><p>No se encontraron productos con los filtros actuales.</p></div></td></tr>';
    return;
  }
  tbody.innerHTML = productos.map(p => {
    const estado = getEstado(p.cantidad, p.stock_minimo);
    const claseEstado = estado === 'Suficiente' ? 'success' : estado === 'Bajo' ? 'warning' : 'danger';
    const iconoEstado = estado === 'Suficiente' ? '✅' : estado === 'Bajo' ? '⚠️' : '🚨';
    return `<tr>
      <td><strong>${p.nombre}</strong></td>
      <td>${p.categoria || '-'}</td>
      <td><strong>${p.cantidad}</strong></td>
      <td>${p.stock_minimo}</td>
      <td>$${Number(p.precio).toLocaleString('es-CO')}</td>
      <td>${p.ubicacion || '-'}</td>
      <td>${p.fecha_vencimiento ? formatDate(p.fecha_vencimiento) : '-'}</td>
      <td><span class="estado-badge ${claseEstado}">${iconoEstado} ${estado}</span></td>
      <td>
        <div class="acciones-btns">
          <button class="btn-icon qr" onclick="verQR(${p.id}, '${p.nombre.replace(/'/g, "\\'")}')" title="Ver QR">📷</button>
          <button class="btn-icon edit" onclick="editarProducto(${p.id})" title="Editar">✏️</button>
          <button class="btn-icon delete" onclick="confirmarEliminar(${p.id}, '${p.nombre.replace(/'/g, "\\'")}')" title="Eliminar">🗑️</button>
        </div>
      </td>
    </tr>`;
  }).join('');
}

function getEstado(cantidad, stockMin) {
  if (cantidad > stockMin) return 'Suficiente';
  if (cantidad === stockMin) return 'Bajo';
  return 'Crítico';
}

async function verQR(id, nombre) {
  productoQR = { id, nombre };
  const modal = document.getElementById('modalQR');
  document.getElementById('qrNombre').textContent = nombre;
  document.getElementById('qrContainer').innerHTML = '';
  const canvas = document.createElement('canvas');
  await QRCode.toCanvas(canvas, JSON.stringify({ id, nombre }), { width: 200, margin: 2 });
  document.getElementById('qrContainer').appendChild(canvas);
  modal.classList.add('active');
}

function descargarQR() {
  const canvas = document.querySelector('#qrContainer canvas');
  if (canvas) {
    const link = document.createElement('a');
    link.download = `QR-${productoQR.nombre}.png`;
    link.href = canvas.toDataURL();
    link.click();
    toast({ title: 'QR descargado', type: 'success' });
  }
}

function imprimirQR() {
  const canvas = document.querySelector('#qrContainer canvas');
  if (!canvas) return;
  const win = window.open('', '_blank');
  win.document.write(`<html><head><title>QR - ${productoQR.nombre}</title></head>
    <body style="text-align:center;font-family:Arial;padding:40px;">
    <h2>${productoQR.nombre}</h2><br>
    <img src="${canvas.toDataURL()}"/><br><br>
    <script>window.onload=function(){window.print();}<\/script></body></html>`);
}

async function editarProducto(id) {
  try {
    showLoader('Cargando producto...');
    const p = await fetch(`${API_URL}/productos/${id}`).then(r => r.json());
    document.getElementById('editId').value = p.id;
    document.getElementById('editNombre').value = p.nombre;
    document.getElementById('editCategoria').value = p.categoria || '';
    document.getElementById('editProveedor').value = p.proveedor || '';
    document.getElementById('editCantidad').value = p.cantidad;
    document.getElementById('editStockMinimo').value = p.stock_minimo;
    document.getElementById('editPrecio').value = p.precio;
    document.getElementById('editUbicacion').value = p.ubicacion || '';
    document.getElementById('editVencimiento').value = p.fecha_vencimiento || '';
    document.getElementById('modalEditar').classList.add('active');
    hideLoader();
  } catch (err) {
    hideLoader();
    toast({ title: 'Error', message: err.message, type: 'error' });
  }
}

let pendingDelete = null;

function confirmarEliminar(id, nombre) {
  pendingDelete = id;
  document.getElementById('confirmMessage').textContent = `¿Estás seguro de eliminar "${nombre}"? Esta acción no se puede deshacer.`;
  document.getElementById('confirmBtn').textContent = `🗑️ Eliminar ${nombre}`;
  document.getElementById('confirmBtn').onclick = async () => {
    cerrarModal('modalConfirm');
    await eliminarProducto(pendingDelete);
    pendingDelete = null;
  };
  document.getElementById('modalConfirm').classList.add('active');
}

async function eliminarProducto(id) {
  try {
    showLoader('Eliminando producto...');
    await fetch(`${API_URL}/productos/${id}`, { method: 'DELETE' });
    toast({ title: 'Producto eliminado', type: 'success' });
    refreshAll();
  } catch (err) {
    toast({ title: 'Error', message: err.message, type: 'error' });
  }
  hideLoader();
}

function mostrarModalMovimiento(tipo) {
  document.getElementById('movimientoTitulo').textContent = tipo === 'entrada' ? '📥 Registrar Entrada' : '📤 Registrar Salida';
  document.getElementById('formMovimiento').dataset.tipo = tipo;
  document.getElementById('modalMovimiento').classList.add('active');
}

function verQRProducto() {
  if (productoEscaneado) verQR(productoEscaneado.id, productoEscaneado.nombre);
}

async function iniciarEscaner() {
  detenerEscaner();
  try {
    const Html5Qrcode = window.Html5Qrcode;
    if (!Html5Qrcode) {
      document.getElementById('reader').innerHTML = '<p style="padding:20px;color:var(--text-secondary);">Biblioteca QR no cargada</p>';
      return;
    }
    html5QrCode = new Html5Qrcode('reader');
    await html5QrCode.start({ facingMode: 'environment' }, { fps: 10, qrbox: 250 },
      async (decodedText) => {
        try {
          const data = JSON.parse(decodedText);
          const res = await fetch(`${API_URL}/productos/${data.id}`);
          if (res.ok) {
            productoEscaneado = await res.json();
            document.getElementById('resultadoScan').style.display = 'block';
            mostrarInfoScan(productoEscaneado);
            toast({ title: 'Producto escaneado', message: productoEscaneado.nombre, type: 'success' });
          }
        } catch {
          toast({ title: 'Producto no encontrado', type: 'error' });
        }
      }, () => {});
  } catch {
    document.getElementById('reader').innerHTML = '<p style="padding:20px;color:var(--text-secondary);">📷 Cámara no disponible</p>';
  }
}

function mostrarInfoScan(p) {
  const estado = getEstado(p.cantidad, p.stock_minimo);
  const claseEstado = estado === 'Suficiente' ? 'success' : estado === 'Bajo' ? 'warning' : 'danger';
  document.getElementById('infoProductoScan').innerHTML = `
    <div class="info-row"><span class="info-label">Nombre:</span><span class="info-value">${p.nombre}</span></div>
    <div class="info-row"><span class="info-label">Categoría:</span><span class="info-value">${p.categoria || '-'}</span></div>
    <div class="info-row"><span class="info-label">Cantidad:</span><span class="info-value"><strong>${p.cantidad}</strong></span></div>
    <div class="info-row"><span class="info-label">Stock Mín:</span><span class="info-value">${p.stock_minimo}</span></div>
    <div class="info-row"><span class="info-label">Precio:</span><span class="info-value">$${Number(p.precio).toLocaleString('es-CO')}</span></div>
    <div class="info-row"><span class="info-label">Ubicación:</span><span class="info-value">${p.ubicacion || '-'}</span></div>
    <div class="info-row"><span class="info-label">Vencimiento:</span><span class="info-value">${p.fecha_vencimiento ? formatDate(p.fecha_vencimiento) : '-'}</span></div>
    <div class="info-row"><span class="info-label">Estado:</span><span class="estado-badge ${claseEstado}">${estado}</span></div>`;
}

function detenerEscaner() {
  if (html5QrCode) {
    html5QrCode.stop().then(() => { html5QrCode = null; }).catch(() => {});
  }
}

function cerrarModal(id) {
  document.getElementById(id).classList.remove('active');
}

function formatDate(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
}

function exportarExcel() {
  window.open(`${API_URL}/exportar/excel`, '_blank');
  toast({ title: 'Exportando inventario', message: 'Descargando archivo CSV...', type: 'info' });
}
