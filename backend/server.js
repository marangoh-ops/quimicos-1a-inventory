const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('../database/db');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'frontend')));

app.get('/api/productos', (req, res) => {
  const { buscar, categoria, estado } = req.query;
  let sql = 'SELECT * FROM productos WHERE 1=1';
  const params = [];

  if (buscar) {
    sql += ' AND nombre LIKE ?';
    params.push(`%${buscar}%`);
  }
  if (categoria && categoria !== 'todas') {
    sql += ' AND categoria = ?';
    params.push(categoria);
  }

  db.all(sql, params, (err, productos) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    let filtrados = productos;
    if (estado === 'bajo') {
      filtrados = productos.filter(p => p.cantidad <= p.stock_minimo);
    } else if (estado === 'critico') {
      filtrados = productos.filter(p => p.cantidad < p.stock_minimo);
    } else if (estado === 'vencer') {
      const treintaDias = new Date();
      treintaDias.setDate(treintaDias.getDate() + 30);
      filtrados = productos.filter(p => {
        if (!p.fecha_vencimiento) return false;
        return new Date(p.fecha_vencimiento) <= treintaDias;
      });
    }

    res.json(filtrados);
  });
});

app.get('/api/categorias', (req, res) => {
  db.all('SELECT DISTINCT categoria FROM productos WHERE categoria IS NOT NULL AND categoria != ""', [], (err, rows) => {
    res.json(rows.map(r => r.categoria));
  });
});

app.get('/api/productos/:id', (req, res) => {
  db.get('SELECT * FROM productos WHERE id = ?', [req.params.id], (err, producto) => {
    if (err) return res.status(500).json({ error: err.message });
    if (producto) res.json(producto);
    else res.status(404).json({ error: 'Producto no encontrado' });
  });
});

app.post('/api/productos', (req, res) => {
  const { nombre, categoria, proveedor, precio, cantidad, stock_minimo, ubicacion, fecha_vencimiento } = req.body;
  if (!nombre) return res.status(400).json({ error: 'El nombre es requerido' });

  db.run(`
    INSERT INTO productos (nombre, categoria, proveedor, precio, cantidad, stock_minimo, ubicacion, fecha_vencimiento)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `, [nombre, categoria || '', proveedor || '', precio || 0, cantidad || 0, stock_minimo || 5, ubicacion || '', fecha_vencimiento || null], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    db.get('SELECT * FROM productos WHERE id = ?', [this.lastID], (err, producto) => res.status(201).json(producto));
  });
});

app.put('/api/productos/:id', (req, res) => {
  const { nombre, categoria, proveedor, precio, cantidad, stock_minimo, ubicacion, fecha_vencimiento } = req.body;
  db.run(`
    UPDATE productos SET nombre=?, categoria=?, proveedor=?, precio=?, cantidad=?, stock_minimo=?, ubicacion=?, fecha_vencimiento=?, updated_at=CURRENT_TIMESTAMP WHERE id=?
  `, [nombre, categoria, proveedor, precio, cantidad, stock_minimo, ubicacion, fecha_vencimiento, req.params.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes > 0) {
      db.get('SELECT * FROM productos WHERE id = ?', [req.params.id], (err, producto) => res.json(producto));
    } else {
      res.status(404).json({ error: 'Producto no encontrado' });
    }
  });
});

app.delete('/api/productos/:id', (req, res) => {
  db.run('DELETE FROM productos WHERE id = ?', [req.params.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes > 0) res.json({ message: 'Producto eliminado' });
    else res.status(404).json({ error: 'Producto no encontrado' });
  });
});

app.post('/api/productos/:id/movimiento', (req, res) => {
  const { tipo, cantidad } = req.body;
  const id = req.params.id;

  db.get('SELECT * FROM productos WHERE id = ?', [id], (err, producto) => {
    if (!producto) return res.status(404).json({ error: 'Producto no encontrado' });

    const nuevaCantidad = tipo === 'entrada' ? producto.cantidad + cantidad : Math.max(0, producto.cantidad - cantidad);

    db.run('UPDATE productos SET cantidad = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [nuevaCantidad, id], function(err) {
      if (err) return res.status(500).json({ error: err.message });

      db.run('INSERT INTO movimientos (producto_id, tipo, cantidad) VALUES (?, ?, ?)', [id, tipo, cantidad], function() {
        db.get('SELECT * FROM productos WHERE id = ?', [id], (err, productoActualizado) => res.json(productoActualizado));
      });
    });
  });
});

app.get('/api/movimientos', (req, res) => {
  const { producto_id } = req.query;
  let sql = 'SELECT m.*, p.nombre as producto_nombre FROM movimientos m LEFT JOIN productos p ON m.producto_id = p.id';
  const params = [];
  if (producto_id) {
    sql += ' WHERE m.producto_id = ?';
    params.push(producto_id);
  }
  sql += ' ORDER BY m.fecha DESC LIMIT 100';
  db.all(sql, params, (err, movimientos) => res.json(movimientos));
});

app.get('/api/exportar/excel', (req, res) => {
  db.all('SELECT id, nombre, categoria, proveedor, precio, cantidad, stock_minimo, ubicacion, fecha_vencimiento, created_at FROM productos', [], (err, productos) => {
    if (err) return res.status(500).json({ error: err.message });

    let csv = 'ID,Nombre,Categoría,Proveedor,Precio,Cantidad,Stock Mínimo,Ubicación,Vencimiento,Fecha Registro\n';
    productos.forEach(p => {
      csv += `${p.id},"${p.nombre}","${p.categoria}","${p.proveedor}",${p.precio},${p.cantidad},${p.stock_minimo},"${p.ubicacion}","${p.fecha_vencimiento || ''}","${p.created_at}"\n`;
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=inventario_quimicos_1a.csv');
    res.send(csv);
  });
});

app.get('/api/estadisticas', (req, res) => {
  db.all('SELECT * FROM productos', [], (err, productos) => {
    const total = productos.length;
    const bajoStock = productos.filter(p => p.cantidad <= p.stock_minimo).length;
    const critico = productos.filter(p => p.cantidad < p.stock_minimo).length;

    const treintaDias = new Date();
    treintaDias.setDate(treintaDias.getDate() + 30);
    const porVencer = productos.filter(p => {
      if (!p.fecha_vencimiento) return false;
      return new Date(p.fecha_vencimiento) <= treintaDias;
    }).length;

    const categorias = [...new Set(productos.map(p => p.categoria).filter(c => c))];
    const valorTotal = productos.reduce((sum, p) => sum + (p.precio * p.cantidad), 0);

    res.json({
      total, bajoStock, critico, porVencer,
      numCategorias: categorias.length,
      valorTotal: valorTotal.toFixed(2),
      categorias
    });
  });
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`INVETQUIM QR corriendo en http://localhost:${PORT}`);
});