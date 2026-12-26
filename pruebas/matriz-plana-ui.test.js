/* Matriz plana en pantalla: la cantidad no se escribe, sale de los cómputos.
   Se comprueba el enlace al editar, agregar y borrar filas, y al descartar. */
'use strict';
const fs = require('fs'), path = require('path'), { JSDOM } = require('jsdom');
const dir = path.join(__dirname, '..'), errores = [];
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) errores.push(m); };
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8').replace(/<script[^>]*src=[^>]*><\/script>/g, '');
const w = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://localhost/' }).window;
w.alert = () => { }; w.confirm = () => true; w.scrollTo = () => { };
w.eval(['js/motor.js', 'js/importador.js', 'js/xlsx.js', 'js/reportes.js', 'js/ui.js']
  .map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n;\n') + '\n;window.MOTOR=MOTOR;');
w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
const M = w.MOTOR, $ = s => w.document.querySelector(s);
const clic = e => e.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
const escribir = (e, v) => { e.value = v; e.dispatchEvent(new w.Event('input', { bubbles: true })); };
const acc = a => clic($(`[data-acc="${a}"]`));
const espera = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const P = M.proyecto();
  if (!P.modulos.length) P.modulos.push({ id: M.nid(), n: 'M1', items: [] });
  const nuevo = (d, cant, plana) => {
    const it = M.importarApuEditado({ d, u: 'm2', cant, c: [] });
    it.computos = [{ d: 'Cantidad del Excel', n: cant, l: '', a: '', h: '', ar: '', vo: '' }];
    if (plana) it.matrizPlana = true;
    return it.id;
  };
  const libre = nuevo('Ítem común', 5, false), id = nuevo('Ítem de matriz', 10.125, true);
  w.document.querySelector('#buscaPres').dispatchEvent(new w.Event('input', { bubbles: true }));
  const cant = x => $(`#tblPresupuesto tr[data-item="${x}"] [data-campo="cant"]`);
  ok(cant(id) && cant(id).readOnly, 'la cantidad del ítem de matriz no se puede escribir');
  ok(cant(libre) && !cant(libre).readOnly, 'la de un ítem común sí');

  const sel = $('#selItemComputo');
  if (![...sel.options].some(o => o.value === id)) sel.innerHTML += `<option value="${id}">x</option>`;
  sel.value = id; sel.dispatchEvent(new w.Event('change', { bubbles: true }));
  const celda = (k, c) => $(`#cuerpoComputos [data-comp="${k}"][data-c="${c}"]`);
  escribir(celda(0, 'd'), 'Planta baja');
  ok(M.getItem(id).cant === 10.125, 'cambiar solo el texto no redondea la cantidad');
  escribir(celda(0, 'n'), '20');
  ok(M.getItem(id).cant === 20, 'editar un cómputo cambia la cantidad al instante');
  await espera(500);
  ok(cant(id).value === '20', 'y se ve en el presupuesto');
  acc('addComputo');
  ok(M.getItem(id).computos.length === 2 && M.getItem(id).cant === M.totalComputos(M.getItem(id)), 'agregar una fila mantiene el enlace');
  clic($('#cuerpoComputos [data-delcomp="0"]'));
  ok(M.getItem(id).cant === M.totalComputos(M.getItem(id)), 'borrar una fila mantiene el enlace');
  acc('descartarCambios');
  clic([...w.document.querySelectorAll('#modalPie button')].find(b => /Descartar/.test(b.textContent)));
  ok(M.getItem(id).cant === 10.125, 'descartar vuelve a la cantidad original');
  sel.value = libre; sel.dispatchEvent(new w.Event('change', { bubbles: true }));
  escribir(celda(0, 'n'), '99');
  ok(M.getItem(libre).cant === 5, 'en un ítem común los cómputos no pisan la cantidad');
  console.log(errores.length ? '\nPROBLEMAS: ' + errores.length : '\nTodo en orden');
  process.exit(errores.length ? 1 : 0);
})().catch(e => { console.log('Error: ' + e.stack); process.exit(1); });
