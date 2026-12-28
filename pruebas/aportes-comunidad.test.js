/* El filtro por tipo de proyecto de «APORTES COMUNIDAD»: sale solo en esa
   base, cuenta bien, y no se queda puesto al cambiar de base. */
'use strict';
const { JSDOM } = require('jsdom');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..');
const leer = f => fs.readFileSync(path.join(dir, f), 'utf8');
let fallas = 0;
const ok = (c, t) => { console.log((c ? '  ✓ ' : '  ✗ ') + t); if (!c) fallas++; };

const w = new JSDOM(leer('index.html'), { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://openboq.local/' }).window;
w.alert = () => {};
const apu = (n, cod, d) => [n, cod, d, 'm3', 10, 5, 0, [[1, 1, 1], [2, 1, 31]]];
const ins = [[1, 'M', 'Arena', 'm3', 10], [2, 'O', 'Peón', 'hr', 5]];
w.OPENBOQ_DB = { version: '1', bases: [
  { id: 1, n: 'OTRA BASE', f: '', ins, apus: [apu(1, 'EST-001', 'Zapata'), apu(2, 'X9', 'Muro')] },
  { id: 26, n: 'APORTES COMUNIDAD', f: '', ins, apus: [apu(1, 'EST-001', 'Zapata corrida'), apu(2, 'EST-002', 'Columna'), apu(3, 'CAR-001', 'Terraplén')] }
], stats: { bases: 2, apus: 5, insumos: 4, componentes: 10 } };
w.eval(['js/motor.js', 'js/xlsx.js', 'js/reportes.js', 'js/ui.js'].map(leer).join('\n;\n'));
w.document.dispatchEvent(new w.Event('DOMContentLoaded'));

const $ = s => w.document.querySelector(s), n = () => w.document.querySelectorAll('#listaBase li').length;
const cambiar = (s, v) => { $(s).value = v; $(s).dispatchEvent(new w.Event('change', { bubbles: true })); };
cambiar('#selBaseFiltro', '1');
ok($('#selTipoAporte').hidden && n() === 2, 'en otra base no aparece, aunque sus códigos se parezcan');
cambiar('#selBaseFiltro', '26');
ok(!$('#selTipoAporte').hidden && n() === 3, 'en APORTES COMUNIDAD aparece y arranca mostrando todo');
ok([...$('#selTipoAporte').options].map(o => o.textContent).join('|') ===
  'Todos los tipos de proyecto (3)|Estructuras y edificación (2)|Carreteras y caminos (1)', 'lista solo los tipos que hay, con su cantidad');
cambiar('#selTipoAporte', 'CAR');
ok(n() === 1 && /Terraplén/.test($('#listaBase').textContent), 'filtra por tipo');
cambiar('#selTipoAporte', 'EST');
$('#buscaBase').value = 'columna';
$('#selBaseFiltro').dispatchEvent(new w.Event('change', { bubbles: true }));
ok(n() === 1 && /Columna/.test($('#listaBase').textContent), 'se combina con la búsqueda');
$('#buscaBase').value = '';
cambiar('#selBaseFiltro', '1');
ok(n() === 2, 'al volver a otra base el filtro no la recorta');
$('#chkTodasBases').checked = true;
cambiar('#selBaseFiltro', '26');
ok($('#selTipoAporte').hidden && n() === 5, 'buscando en todas las bases no filtra');

/* el aviso: sale solo al cargar la página, 250 ms después del arranque */
const clic = s => $(s).dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
const inicio = () => $('#inicio').classList.contains('on'), aviso = () => !$('#avisoComunidad').hidden;
setTimeout(() => {
  ok(inicio() && aviso() && !$('#avisoComunidad').querySelector('img,svg'), 'al cargar sale el aviso sobre el inicio, solo con texto');
  clic('.comu-x');
  ok(!aviso() && inicio(), 'la X cierra el aviso y deja el inicio');
  $('#avisoComunidad').hidden = false;
  w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  ok(!aviso() && inicio(), 'Esc cierra solo el aviso');
  $('#avisoComunidad').hidden = false;
  clic('.comu-caja');
  ok(aviso(), 'un clic en el texto no lo cierra');
  $('#chkTodasBases').checked = true;
  clic('[data-aviso=ver]');
  ok(!aviso() && !inicio() && $('#selBaseFiltro').value === '26' && n() === 3, '«Ver» muestra la base completa, sin filtros puestos');
  ok(!Object.keys(w.localStorage).some(k => /aviso/.test(k)), 'no se guarda nada: vuelve a salir en la próxima carga');
  terminar();
}, 600);

function terminar() {
  console.log(fallas ? '\n' + fallas + ' ERROR(ES)' : '\nSIN ERRORES');
  process.exit(fallas ? 1 : 0);
}
