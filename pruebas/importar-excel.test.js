/* =========================================================================
   Importar un presupuesto desde Excel
   -------------------------------------------------------------------------
   Lo que se cuida:

   1. El lector (js/lector_excel.js) lee lo mismo que se escribió: se arma un
      libro con js/xlsx.js —el escritor de la propia aplicación— y se lee.
   2. Un presupuesto armado como «una hoja por ítem» (Formulario B-2 del DBC)
      entra con los precios unitarios que da el motor, que tienen que ser los
      del archivo. El importador no calcula plata: lo hace js/motor.js.
   3. Casos reales (cinco formatos de consultores distintos, .xls y .xlsx):
      total, cantidad de ítems y los defectos del archivo que hay que
      encontrar. No se versionan: van en muestras/excel/<obra>/ y la lista
      en pruebas/casos-reales.local.json («importarExcel»). Sin la lista,
      esa parte se omite.
   ========================================================================= */
'use strict';

const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = path.join(__dirname, '..');
const errores = [];
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) errores.push(m); };

const ctx = { console, TextDecoder, TextEncoder, DecompressionStream, Response, ReadableStream, Blob,
  localStorage: { getItem: () => null, setItem() { }, removeItem() { } } };
ctx.window = ctx;
vm.createContext(ctx);
const G = { 'js/motor.js': 'MOTOR', 'js/xlsx.js': 'XLSX', 'js/lector_excel.js': 'LECTOR_EXCEL', 'js/importar_excel.js': 'IMPORTAR_EXCEL' };
for (const f in G) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8') + `;window.${G[f]}=${G[f]};`, ctx, { filename: f });
const { MOTOR: M, XLSX, LECTOR_EXCEL: L, IMPORTAR_EXCEL: I } = ctx;

/* ---------------- un presupuesto chico, «una hoja por ítem» ---------------- */
const PCT = { cargas: 55, ivaMO: 14.94, herr: 6, gg: 5, util: 7, it: 3.09 };
const ITEMS = [
  { d: 'Excavación de hoyos', u: 'Hoyo', cant: 120, M: [['Estacas', 'Pza.', 2, 10]], O: [['Peón', 'Hr.', 1.5, 12], ['Capataz', 'Hr.', 0.2, 25]], E: [['Camioneta 4x4', 'Hr.', 0.5, 80]] },
  { d: 'Plantado de postes de 9 m', u: 'Pza.', cant: 35, M: [['Poste de eucalipto 9 m', 'Pza.', 1, 850.5], ['Grava', 'm3', 0.12, 180]], O: [['Liniero', 'Hr.', 2, 19]], E: [] }
];
/* el precio unitario como lo calcula la planilla (la cadena del SABS) */
function puPlanilla(it) {
  const s = l => l.reduce((t, x) => t + x[2] * x[3], 0);
  const m = s(it.M), o = s(it.O), e = s(it.E);
  const tmo = o * (1 + PCT.cargas / 100) * (1 + PCT.ivaMO / 100);
  const teq = e + tmo * PCT.herr / 100;
  const sub = m + tmo + teq;
  const p1 = sub * (1 + PCT.gg / 100), p2 = p1 * (1 + PCT.util / 100);
  return Math.round(p2 * (1 + PCT.it / 100) * 100) / 100;
}
const T = v => ({ v, t: 's' }), N = v => ({ v, t: 'n' });
function libroDePrueba() {
  const hojas = [];
  const b1 = new XLSX.Hoja('PRESUP. GRAL.');
  b1.fila([T('PRESUPUESTO GENERAL DE LA OBRA')]).fila([T('Proyecto: Prueba de importación')]).blanco();
  b1.fila([T('ÍTEM'), T('Descripción'), T('Unidad'), T('Cantidad'), T('Precio Unitario (Bs.)'), T('Precio Total (Bs.)')]);
  let total = 0;
  ITEMS.forEach((it, i) => {
    const pu = puPlanilla(it); total += Math.round(pu * it.cant * 100) / 100;
    b1.fila([N(i + 1), T(it.d), T(it.u), N(it.cant), N(pu), N(Math.round(pu * it.cant * 100) / 100)]);
  });
  b1.fila([null, null, null, null, T('TOTAL GENERAL BOLIVIANOS'), N(total)]);
  hojas.push(b1);
  ITEMS.forEach((it, i) => {
    const h = new XLSX.Hoja('APU ' + (i + 1));
    h.fila([T('Análisis de Precios Unitarios')]);
    h.fila([T('Ítem: ' + it.d), null, null, null, T('Unidad:'), T(it.u)]).blanco();
    const sec = (n, titulo, l) => {
      h.fila([T(n + '.-'), T(titulo)]);
      h.fila([T('Descripción'), null, T('Unidad'), T('Cantidad'), T('Precio Unit.'), T('Sub Total')]);
      l.forEach(x => h.fila([null, T(x[0]), T(x[1]), N(x[2]), N(x[3]), N(x[2] * x[3])]));
    };
    sec(1, 'MATERIALES:', it.M);
    h.fila([null, T('TOTAL MATERIALES'), null, null, null, N(it.M.reduce((t, x) => t + x[2] * x[3], 0))]);
    sec(2, 'MANO DE OBRA:', it.O);
    h.fila([null, T('SUBTOTAL MANO DE OBRA'), null, null, null, N(it.O.reduce((t, x) => t + x[2] * x[3], 0))]);
    h.fila([null, T('Cargas Sociales = (% del Subtotal de Mano de Obra)'), null, N(PCT.cargas)]);
    h.fila([null, T('Impuestos IVA Mano de Obra = (% de suma de Subtotal de Mano')]);
    h.fila([null, T('de Obra + Cargas Sociales)'), null, N(PCT.ivaMO)]);
    sec(3, 'EQUIPO, MAQUINARIA Y HERRAMIENTAS:', it.E);
    h.fila([null, T('Herramientas = (% del Total de Mano de Obra)'), N(PCT.herr), T('%')]);
    h.fila([T('4.-'), T('GASTOS GENERALES Y ADMINISTRATIVOS:')]);
    h.fila([null, T('Gastos Generales = % de 1 + 2 + 3'), N(PCT.gg), T('%')]);
    h.fila([T('5.-'), T('UTILIDAD:')]);
    h.fila([null, T('Utilidad = % de 1 + 2 + 3 + 4'), N(PCT.util), T('%')]);
    h.fila([T('6.-'), T('IMPUESTOS:')]);
    h.fila([null, T('Impuestos IT = % de 1 + 2 + 3 + 4 + 5'), N(PCT.it), T('%')]);
    h.fila([T('TOTAL PRECIO UNITARIO ADOPTADO'), null, null, null, null, N(puPlanilla(it))]);
    hojas.push(h);
  });
  return { datos: XLSX.libro(hojas), total };
}

(async () => {
  console.log('== El lector lee lo que escribe la aplicación ==');
  const { datos, total } = libroDePrueba();
  const lib = await L.leer(datos);
  ok(lib.tipo === 'xlsx' && lib.hojas.length === 3, 'tres hojas en un .xlsx');
  ok(L.texto(lib.hojas[0].filas[0][0]) === 'PRESUPUESTO GENERAL DE LA OBRA', 'texto de la primera celda');
  ok(lib.hojas[0].filas[4][3].v === 120 && lib.hojas[0].filas[4][3].t === 'n', 'número como número');
  ok(I.numTexto('1.652,2395') === 1652.2395 && I.numTexto('0,5000') === 0.5 && I.numTexto('18373.97') === 18373.97,
    'números escritos como texto, con coma o con punto decimal');

  console.log('== «Una hoja por ítem»: el motor da los precios del archivo ==');
  const r = await I.importar(M, [{ nombre: 'prueba.xlsx', datos }]);
  const s = r.resumen;
  ok(s.formato === 'hoja', 'formato reconocido: ' + s.formato);
  ok(s.items === 2 && s.sinApu.length === 0, 'dos ítems, cada uno con su análisis');
  ok(JSON.stringify(s.params) === JSON.stringify(PCT), 'recargos leídos del análisis, IVA con la etiqueta en dos filas');
  ok(s.deArchivo.length === 0, 'ningún ítem necesita el P.U. del archivo');
  ok(Math.abs(s.totalRecalculado - total) < 0.005, `total ${s.totalRecalculado} = ${M.r2(total)}`);
  const it0 = M.proyecto().modulos[0].items[0];
  ok(it0.comp.length === 4, 'el primer análisis trae sus cuatro insumos');
  it0.comp[0].rend = 3;
  ok(!M.analisis(it0).deArchivo && M.analisis(it0).pu > puPlanilla(ITEMS[0]), 'al editar el análisis manda el cálculo');

  console.log('== Matriz plana: módulos, cantidad 0 y cómputos enlazados ==');
  const matriz = async (nombre, filas) => {
    const h = new XLSX.Hoja(nombre);
    filas.forEach(f => (f.length ? h.fila(f.map(x => (x === null ? null : typeof x === 'number' ? N(x) : T(x)))) : h.blanco()));
    return (await I.importar(M, [{ nombre: 'matriz.xlsx', datos: XLSX.libro([h]) }])).resumen;
  };
  const deMod = () => M.proyecto().modulos.map(m => m.n + ':' + m.items.length).join(' | ');
  let z = await matriz('Hoja1', [
    ['MATRIZ DE ACTIVIDADES DE LA OBRA'],
    ['ÍTEM', 'DESCRIPCIÓN', 'UNIDAD', 'CANTIDAD', 'PRECIO UNITARIO', 'TOTAL'],
    [null, 'OBRAS PRELIMINARES'],
    [1, 'Instalación de faenas', 'glb', 1, 1500.5, 1500.5],
    [2, 'Replanteo', 'm2', 250.125, 4, 1000.5],
    [null, 'SUBTOTAL', null, null, null, 2501],
    ['OBRA GRUESA'],
    [3, 'Punto de apoyo', 'pto', 0, 80, 0],
    [4, 'Zapatas H21', 'm3', 12, 1200, 14400],
    [null, 'TOTAL GENERAL', null, null, null, 16901]]);
  ok(z.formato === 'matriz' && z.items === 4, 'formato matriz, cuatro ítems');
  ok(deMod() === 'OBRAS PRELIMINARES:2 | OBRA GRUESA:2', 'conserva los módulos: ' + deMod());
  let its = M.proyecto().modulos.flatMap(m => m.items);
  ok(its[0].desc === 'Instalación de faenas' && its[0].cod === '1', 'la columna ÍTEM es el código, no la descripción');
  ok(its[2].cant === 0 && z.avisos.some(a => /mayor a cero/.test(a) && /Punto de apoyo/.test(a)), 'el ítem con cantidad 0 entra y se avisa');
  ok(its.every(i => i.matrizPlana === true), 'los ítems quedan marcados para enlazar la cantidad');
  ok(its.every(i => Math.abs(M.totalComputos(i) - i.cant) <= 0.005001), 'los cómputos dan la cantidad de cada ítem');
  ok(its[1].cant === 250.125, 'la cantidad conserva sus decimales');
  ok(Math.abs(z.totalRecalculado - 16901) < 0.005, 'total ' + z.totalRecalculado + ' = 16901');
  ok(z.deArchivo.length === 0 && z.sinApu.length === 4, 'sin análisis no se dice que el análisis da otro precio');
  M.deserializar(M.serializar());
  its = M.proyecto().modulos.flatMap(m => m.items);
  ok(its.every(i => i.matrizPlana === true && i.computos.length === (i.cant ? 1 : 0)), 'el enlace sobrevive a guardar y abrir');

  z = await matriz('Metrados', [['DESCRIPCIÓN', 'UNIDAD', 'CANTIDAD'], ['Excavación', 'm3', 10], ['Relleno', 'm3', null], ['Cómputo de muros', 'm2', 3]]);
  ok(z.items === 3 && /precio unitario/.test(z.avisos.join(' ')), 'sin columna de precio también entra, y se avisa');
  ok(M.proyecto().modulos[0].items[1].cant === 0, 'ítem con unidad y sin cantidad: entra en 0');
  z = await matriz('Dist', [['DESCRIPCIÓN', 'UNIDAD', 'DISTRITO 1', 'DISTRITO 2', 'CANTIDAD', 'P.U.'], ['Poste', 'pza', 4, 6, 10, 100]]);
  ok(M.proyecto().modulos[0].items[0].computos.length === 2, 'columnas que suman la cantidad entran como cómputos');
  z = await matriz('Med', [['DESCRIPCIÓN', 'UNIDAD', 'LARGO', 'ANCHO', 'CANTIDAD'], ['Losa', 'm2', 4, 6, 24]]);
  ok(M.totalComputos(M.proyecto().modulos[0].items[0]) === 24, 'largo y ancho no se suman como cómputos');
  z = await matriz('Usd', [['DESCRIPCIÓN', 'UNIDAD', 'CANTIDAD', 'PRECIO UNITARIO ($US)'], ['Losa', 'm2', 2, 10]]);
  ok(z.enDolares && Math.abs(z.totalRecalculado - 139.2) < 0.005, 'precios en dólares pasan a bolivianos');

  console.log('== Lector general: libros con otros títulos y otras columnas ==');
  const fila = f => f.map(x => (x === null ? null : typeof x === 'number' ? N(x) : T(x)));
  const libro = hojas => XLSX.libro(hojas.map(([n, filas]) => {
    const h = new XLSX.Hoja(n); filas.forEach(f => (f.length ? h.fila(fila(f)) : h.blanco())); return h; }));
  const it1 = ITEMS[0], pu1 = puPlanilla(it1);
  const suma = l => l.reduce((t, x) => t + x[2] * x[3], 0);
  const mo1 = suma(it1.O), cs1 = mo1 * PCT.cargas / 100, iva1 = (mo1 + cs1) * PCT.ivaMO / 100, tmo1 = mo1 + cs1 + iva1;
  const herr1 = tmo1 * PCT.herr / 100;
  const b1Export = [['Presupuesto general'], ['Proyecto:', 'Obra exportada'], [],
    ['Nº', 'Descripción', 'Und.', 'Cantidad', 'Unitario', 'Parcial'], ['M-01 OBRAS PRELIMINARES'],
    [1, it1.d, it1.u, 120, pu1, M.r2(120 * pu1)], ['Subtotal M-01 OBRAS PRELIMINARES', null, null, null, null, M.r2(120 * pu1)],
    ['TOTAL PRESUPUESTO', null, null, null, null, M.r2(120 * pu1)]];
  const b2Export = [['Análisis de precios unitarios'], [], ['Ítem 1:  ' + it1.d],
    ['Unidad:', it1.u, 'Cantidad:', 120, 'Módulo:', 'M-01 OBRAS PRELIMINARES'],
    ['Nº', 'Insumo / Parámetro', 'Und.', 'Cant.', 'Unit.', 'Parcial'], ['1. Materiales'],
    ...it1.M.map((x, i) => [i + 1, ...x, x[2] * x[3]]), ['Total materiales', null, null, null, null, suma(it1.M)],
    ['2. Mano de obra'], ...it1.O.map((x, i) => [i + 1, ...x, x[2] * x[3]]),
    ['Subtotal mano de obra', null, null, null, null, mo1], ['Cargas sociales (55%)', null, null, null, null, cs1],
    ['IVA mano de obra (14.94%)', null, null, null, null, iva1], ['Total mano de obra', null, null, null, null, tmo1],
    ['3. Equipo, maquinaria y herramientas'], ...it1.E.map((x, i) => [i + 1, ...x, x[2] * x[3]]),
    ['Herramientas menores (6%)', null, null, null, null, herr1],
    ['Total equipo, maquinaria y herramientas', null, null, null, null, suma(it1.E) + herr1],
    ['4. Gastos generales y administrativos (5%)', null, null, null, null, 1], ['5. Utilidad (7%)', null, null, null, null, 1],
    ['6. Impuestos IT (3.09%)', null, null, null, null, 1], ['PRECIO UNITARIO ADOPTADO (Hoyo)', null, null, null, null, pu1]];
  let g = (await I.importar(M, [{ nombre: 'openboq.xlsx', datos: libro([['Presupuesto general', b1Export], ['Análisis de precios', b2Export]]) }])).resumen;
  ok(g.formato === 'general' && g.items === 1 && g.sinApu.length === 0, 'el Excel que exporta OpenBOQ vuelve a entrar con su análisis');
  ok(JSON.stringify(g.params) === JSON.stringify(PCT), 'porcentajes escritos en la etiqueta «(55%)»');
  ok(g.incoherentes.length === 0 && g.deArchivo.length === 0, 'el motor da el mismo precio unitario');
  ok(Math.abs(g.totalRecalculado - g.totalOrigen) < 0.005 && deMod() === 'M-01 OBRAS PRELIMINARES:1', 'mismo total y mismo módulo');

  /* columnas corridas, título con espacios, nombre en la celda de al lado, sin B-1 */
  const suelto = [[null, 'FORMULARIO DE PRECIOS UNITARIOS'], [null, null, 'ACTIVIDAD    :', it1.d], [null, null, 'CANTIDAD    :', 1],
    [null, null, 'UNIDAD    :', it1.u], [null, '1.- ', 'MATERIALES'],
    [null, 'D E S C R I P C I O N', null, 'UNIDAD', 'CANTIDAD', 'PRECIO', 'COSTO', 'PRECIO', 'COSTO'],
    [null, null, null, null, null, 'UNITARIO($us)', 'PARCIAL($us)', 'PRODUCTIVO', 'TOTAL'],
    ...it1.M.map(x => [null, null, x[0], x[1], x[2], null, null, x[3], x[2] * x[3]]),
    [null, null, 'TOTAL MATERIALES', null, null, null, null, null, suma(it1.M)], [null, '2.- ', 'MANO DE OBRA'],
    ...it1.O.map(x => [null, null, x[0], x[1], x[2], null, null, x[3], x[2] * x[3]]),
    [null, null, 'SUBTOTAL MANO DE OBRA', null, null, null, null, null, mo1],
    [null, null, 'CARGAS SOCIALES = (% DEL SUBTOTAL)', null, 55, null, null, null, cs1],
    [null, null, 'IMPUESTOS IVA MANO DE OBRA = (14,94% DE MANO'],
    [null, null, 'DE OBRA + CARGAS SOCIALES)', null, 14.94, null, null, null, iva1],
    [null, '3.- ', 'EQUIPO, MAQUINARIA Y HERRAMIENTAS'],
    ...it1.E.map(x => [null, null, x[0], x[1], x[2], null, null, x[3], x[2] * x[3]]),
    [null, null, 'HERRAMIENTAS = (% DEL TOTAL)', 6, '%', null, null, null, herr1],
    [null, null, 'TOTAL EQUIPO, MAQUINARIA Y HERRAMIENTAS', null, null, null, null, null, suma(it1.E) + herr1],
    [null, null, 'GASTOS GENERALES = % DE 1 + 2 + 3', 5, '%', null, null, null, 1], [null, null, 'UTILIDAD = % DE 1 + 2 + 3 + 4', 7, '%', null, null, null, 1],
    [null, null, 'IMPUESTOS IT = % DE 1 + 2 + 3 + 4 + 5', 3.09, '%', null, null, null, 1],
    [null, 'TOTAL PRECIO UNITARIO ADOPTADO', null, null, null, null, null, null, pu1]];
  g = (await I.importar(M, [{ nombre: 'suelto.xlsx', datos: libro([['VA1', suelto]]) }])).resumen;
  ok(g.formato === 'general' && g.items === 1 && /no traen el presupuesto general/.test(g.avisos.join(' ')), 'solo análisis, sin B-1: entran y se avisa');
  ok(JSON.stringify(g.params) === JSON.stringify(PCT) && g.incoherentes.length === 0 && g.deArchivo.length === 0,
    'columnas de precio y costo halladas por la aritmética; mismo precio');
  const malo = suelto.map(f => f.slice()); malo.find(f => f[2] === 'Peón')[8] = 99;
  malo.find(f => f[2] === 'SUBTOTAL MANO DE OBRA')[8] = mo1 + 81;
  g = (await I.importar(M, [{ nombre: 'malo.xlsx', datos: libro([['VA1', malo]]) }])).resumen;
  ok(g.incoherentes.length === 1, 'un renglón que no multiplica bien se avisa, no se corrige');

  z = await matriz('Hoja1', [['FORMULARIO B-1'], ['Item', 'Descripción', 'Unidad', 'Cantidad', 'Prec.Unit.', 'Literal', 'Prec. Total', 'En $US.'],
    ['>', 'M01 - OBRA GRUESA', null, null, null, null, 200, 28.74], [1, 'Zapatas', 'm3', 2, 100, 'Cien 00/100', 200, 28.74],
    [null, 'TOTAL PRESUPUESTO:', null, null, null, null, 200, 28.74], [null, 'Son: Doscientos 00/100'], [2, 'Tinglado', 'm2', 5, 10, 'Diez', 50, 7.18]]);
  ok(!z.enDolares && Math.abs(z.totalRecalculado - 200) < 0.005, 'la columna aparte «En $US.» no convierte el presupuesto: ' + z.totalRecalculado);
  ok(deMod() === 'M01 - OBRA GRUESA:1' && z.totalOrigen === 200, '«Prec.Unit.» y «>» se entienden; el total es el de Bs');
  ok(/otro presupuesto debajo del total, con 1/.test(z.avisos.join(' ')), 'avisa que hay otro presupuesto debajo del total');

  console.log('== No es un presupuesto ==');
  let error = '';
  try { await I.importar(M, [{ nombre: 'x.xlsx', datos: XLSX.libro([new XLSX.Hoja('Hoja1').fila([T('hola')])]) }]); }
  catch (e) { error = e.message; }
  ok(/No se reconoce el formato/.test(error), 'un Excel cualquiera se rechaza con un mensaje claro');
  ok(/«Hoja1»: no tiene una fila de encabezados/.test(error), 'y dice qué se vio en la hoja y qué falta');

  /* ---------------- casos reales ---------------- */
  const lista = path.join(__dirname, 'casos-reales.local.json');
  const casos = fs.existsSync(lista) ? (JSON.parse(fs.readFileSync(lista, 'utf8')).importarExcel || []) : [];
  if (!casos.length) console.log('== Casos reales: omitidos (sin «importarExcel» en casos-reales.local.json) ==');
  for (const c of casos) {
    const d = path.resolve(dir, c.dir || c.archivo);
    c.dir = c.dir || path.basename(c.archivo);
    if (!fs.existsSync(d)) { console.log('  –  ' + c.dir + ': no está, se omite'); continue; }
    const arch = c.archivo ? [{ nombre: path.basename(d), datos: fs.readFileSync(d) }] : fs.readdirSync(d).filter(f => /\.xlsx?$/i.test(f)).map(f => ({ nombre: f, datos: fs.readFileSync(path.join(d, f)) }));
    const x = (await I.importar(M, arch)).resumen;
    console.log('== ' + c.dir + ' (' + x.formato + ') ==');
    ok(x.formato === c.formato, 'formato ' + x.formato);
    ok(x.items === c.items && x.sinApu.length === (c.sinApu || 0), `${x.items} ítems, ${x.sinApu.length} sin análisis`);
    ok(Math.abs(x.totalRecalculado - c.total) < 0.005, `total ${x.totalRecalculado} (esperado ${c.total})`);
    ok(x.deArchivo.length === c.deArchivo, `${x.deArchivo.length} ítem(s) con el P.U. del archivo (esperado ${c.deArchivo})`);
    if (c.incoherentes !== undefined) ok(x.incoherentes.length === c.incoherentes, `${x.incoherentes.length} análisis que no suman su total`);
    if (c.monedaCruzada !== undefined) ok(x.monedaCruzada.length === c.monedaCruzada, `${x.monedaCruzada.length} precio(s) en Bs copiados como $US`);
  }

  console.log(errores.length ? '\nPROBLEMAS: ' + errores.length : '\nTodo en orden');
  process.exit(errores.length ? 1 : 0);
})().catch(e => { console.log('Error: ' + (e && e.stack || e)); process.exit(1); });
