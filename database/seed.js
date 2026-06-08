const db = require('./db');

const productos = [
  { nombre: 'Hipoclorito de sodio al 13%', categoria: 'Desinfectantes', proveedor: 'Químicos del Valle', precio: 8500, cantidad: 45, stock_minimo: 10, ubicacion: 'Estante A-1', fecha_vencimiento: '2027-06-15', meses_vida: 14 },
  { nombre: 'Ácido muriático al 33%', categoria: 'Químicos industriales', proveedor: 'Industrias Químicas Ltda', precio: 12000, cantidad: 30, stock_minimo: 8, ubicacion: 'Estante B-2', fecha_vencimiento: '2026-12-20', meses_vida: 8 },
  { nombre: 'Soda cáustica en escamas 98%', categoria: 'Químicos industriales', proveedor: 'Alcalis de Colombia', precio: 15000, cantidad: 25, stock_minimo: 5, ubicacion: 'Estante B-3', fecha_vencimiento: '2027-10-10', meses_vida: 18 },
  { nombre: 'Amonio cuaternario grado 5', categoria: 'Desinfectantes', proveedor: 'Diquim S.A.S', precio: 18000, cantidad: 20, stock_minimo: 6, ubicacion: 'Estante A-2', fecha_vencimiento: '2027-03-22', meses_vida: 11 },
  { nombre: 'Alcohol industrial 96º', categoria: 'Solventes', proveedor: 'Destilería Nacional', precio: 6500, cantidad: 60, stock_minimo: 15, ubicacion: 'Estante C-1', fecha_vencimiento: '2027-08-05', meses_via: 16 },
  { nombre: 'Alcohol antiséptico 70º', categoria: 'Desinfectantes', proveedor: 'Farmaquímica S.A', precio: 7200, cantidad: 50, stock_minimo: 12, ubicacion: 'Estante A-3', fecha_vencimiento: '2027-05-30', meses_vida: 13 },
  { nombre: 'Desengrasante industrial concentrado', categoria: 'Limpieza industrial', proveedor: 'Lubricantes y Químicos', precio: 22000, cantidad: 15, stock_minimo: 4, ubicacion: 'Estante D-1', fecha_vencimiento: '2027-09-18', meses_vida: 17 },
  { nombre: 'Jabón líquido antibacterial x 5L', categoria: 'Aseo institucional', proveedor: 'Aseo Total S.A.S', precio: 28000, cantidad: 35, stock_minimo: 8, ubicacion: 'Estante E-1', fecha_vencimiento: '2027-07-12', meses_vida: 15 },
  { nombre: 'Detergente industrial en polvo x 20kg', categoria: 'Limpieza industrial', proveedor: 'Detergentes del Café', precio: 45000, cantidad: 10, stock_minimo: 3, ubicacion: 'Estante D-2', fecha_vencimiento: '2027-11-25', meses_vida: 19 },
  { nombre: 'Ambientador líquido floral x 4L', categoria: 'Aseo institucional', proveedor: 'Aromas Químicos', precio: 16000, cantidad: 40, stock_minimo: 10, ubicacion: 'Estante E-2', fecha_vencimiento: '2027-04-08', meses_vida: 12 },
  { nombre: 'Cloro granulado al 70%', categoria: 'Desinfectantes', proveedor: 'Químicos del Valle', precio: 32000, cantidad: 8, stock_minimo: 4, ubicacion: 'Estante A-1', fecha_vencimiento: '2027-02-14', meses_vida: 10 },
  { nombre: 'Suavizante textil concentrado x 4L', categoria: 'Aseo institucional', proveedor: 'Aseo Total S.A.S', precio: 19000, cantidad: 28, stock_minimo: 7, ubicacion: 'Estante E-3', fecha_vencimiento: '2027-10-30', meses_vida: 18 },
  { nombre: 'Limpiavidrios con amoníaco x 4L', categoria: 'Limpieza industrial', proveedor: 'Crystal Clean', precio: 12500, cantidad: 55, stock_minimo: 12, ubicacion: 'Estante D-3', fecha_vencimiento: '2027-01-20', meses_vida: 9 },
  { nombre: 'Desinfectante multipropósito lavanda x 5L', categoria: 'Desinfectantes', proveedor: 'Diquim S.A.S', precio: 14500, cantidad: 42, stock_minimo: 10, ubicacion: 'Estante A-2', fecha_vencimiento: '2027-08-15', meses_vida: 16 },
  { nombre: 'Removedor de cera acrílica x 4L', categoria: 'Limpieza industrial', proveedor: 'Lubricantes y Químicos', precio: 35000, cantidad: 5, stock_minimo: 3, ubicacion: 'Estante D-1', fecha_vencimiento: '2026-11-30', meses_vida: 7 },
  { nombre: 'Peróxido de hidrógeno 50vol', categoria: 'Químicos industriales', proveedor: 'Industrias Químicas Ltda', precio: 9500, cantidad: 18, stock_minimo: 5, ubicacion: 'Estante B-2', fecha_vencimiento: '2027-04-25', meses_vida: 12 },
  { nombre: 'Vinagre industrial 60º', categoria: 'Químicos industriales', proveedor: 'Destilería Nacional', precio: 5500, cantidad: 65, stock_minimo: 15, ubicacion: 'Estante B-1', fecha_vencimiento: '2027-12-01', meses_vida: 20 },
  { nombre: 'Silicona líquida en aerosol', categoria: 'Limpieza industrial', proveedor: 'Lubricantes y Químicos', precio: 11000, cantidad: 22, stock_minimo: 6, ubicacion: 'Estante D-2', fecha_vencimiento: '2027-09-05', meses_vida: 17 },
  { nombre: 'Desinfectante hospitalario grado A', categoria: 'Desinfectantes', proveedor: 'Farmaquímica S.A', precio: 25000, cantidad: 12, stock_minimo: 4, ubicacion: 'Estante A-3', fecha_vencimiento: '2027-03-18', meses_vida: 11 },
  { nombre: 'Limpiador de pisos neutro x 5L', categoria: 'Aseo institucional', proveedor: 'Aseo Total S.A.S', precio: 13500, cantidad: 48, stock_minimo: 10, ubicacion: 'Estante E-1', fecha_vencimiento: '2027-06-28', meses_vida: 14 },
];

db.serialize(() => {
  db.get('SELECT COUNT(*) as count FROM productos', (err, row) => {
    if (err) throw err;
    if (row.count === 0) {
      const stmt = db.prepare(`
        INSERT INTO productos (nombre, categoria, proveedor, precio, cantidad, stock_minimo, ubicacion, fecha_vencimiento)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      productos.forEach(p => {
        stmt.run(p.nombre, p.categoria, p.proveedor, p.precio, p.cantidad, p.stock_minimo, p.ubicacion, p.fecha_vencimiento);
      });
      stmt.finalize();
      console.log(`✓ ${productos.length} productos químicos precargados exitosamente`);
    } else {
      console.log(`✓ Base de datos ya contiene ${row.count} productos`);
    }
  });
});
