#!/usr/bin/env node
/* =========================================================================
   OpenBOQ — pasar presupuestos de Excel a OpenBOQ SIN inteligencia artificial
   -------------------------------------------------------------------------
   El mismo lector que usa la aplicación y la herramienta importar_excel del
   MCP, por consola. No manda nada a internet ni usa ninguna IA.

       node convertir.mjs "C:\Obras\MiObra"              una carpeta = una obra
       node convertir.mjs presupuesto.xlsx apus.xlsx     varios libros = una obra
       node convertir.mjs "C:\Obras" --cada-carpeta      cada subcarpeta, una obra
       opciones:  --ddp        además exporta a formato PRESCOM
                  --salida=X   carpeta donde escribir (por omisión, la del Excel)
                  --pisar      reemplaza lo que ya exista

   Deja MiObra.boq y MiObra.informe.txt con lo que hay que revisar. El lector
   no corrige nada: lo que no cuadra en el Excel se informa.
   ========================================================================= */
import fs from 'node:fs';
import path from 'node:path';
import { MOTOR, EXPORTADOR, IMPORTAR_EXCEL } from './generado/motor.mjs';

const args = process.argv.slice(2);
const op = n => args.includes('--' + n);
const salida = (args.find(a => a.startsWith('--salida=')) || '').slice(9);
const rutas = args.filter(a => !a.startsWith('--')).map(r => path.resolve(r));
const ES_EXCEL = f => /\.xls[xm]?$/i.test(f) && !path.basename(f).startsWith('~$');
const nf = v => Number(v).toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

if (!rutas.length) {
  console.log('Uso: node convertir.mjs <carpeta o archivos de Excel> [--ddp] [--salida=carpeta] [--pisar] [--cada-carpeta]');
  process.exit(1);
}

const deCarpeta = d => fs.readdirSync(d).filter(ES_EXCEL).map(f => path.join(d, f));
let obras = [];
if (op('cada-carpeta')) {
  rutas.forEach(r => fs.readdirSync(r, { withFileTypes: true }).filter(x => x.isDirectory()).forEach(x => {
    const d = path.join(r, x.name); obras.push({ nombre: x.name, dir: d, archivos: deCarpeta(d) });
  }));
  obras = obras.filter(o => o.archivos.length);
} else if (rutas.length === 1 && fs.existsSync(rutas[0]) && fs.statSync(rutas[0]).isDirectory()) {
  obras.push({ nombre: path.basename(rutas[0]), dir: rutas[0], archivos: deCarpeta(rutas[0]) });
} else obras.push({ nombre: path.parse(rutas[0]).name, dir: path.dirname(rutas[0]), archivos: rutas });

function informe(s) {
  const l = [s.nombre, '', `Formato reconocido: ${s.formato}`, `Módulos: ${s.modulos}   Ítems: ${s.items}   Insumos: ${s.insumos}`,
    `Total en OpenBOQ: ${nf(s.totalRecalculado)} Bs` + (isFinite(s.totalOrigen) ? `   Total del Excel: ${nf(s.totalOrigen)} Bs   Diferencia: ${nf(s.totalRecalculado - s.totalOrigen)}` : '   (el Excel no dice su total)'), ''];
  const sec = (t, x) => { if (x.length) l.push(t.toUpperCase(), ...x.map(y => ' - ' + y), ''); };
  sec('Avisos', s.avisos);
  sec('Análisis que no suman su propio total', s.incoherentes.map(x => `${x.cod} ${x.desc}` + (x.sinCosto.length ? ' — sin costo: ' + x.sinCosto.join(', ') : '')));
  sec('Ítems con el precio del archivo (su análisis da otro)', s.deArchivo.map(x => `${x.cod} ${x.desc}: archivo ${nf(x.archivo)}, análisis ${nf(x.calculado)}`));
  sec('Ítems sin análisis', s.sinApu);
  return l.join('\r\n');
}

let malas = 0;
for (const o of obras) {
  try {
    if (!o.archivos.length) throw new Error('no hay archivos .xls, .xlsx ni .xlsm');
    const { resumen: s } = await IMPORTAR_EXCEL.importar(MOTOR, o.archivos.map(f => ({ nombre: path.basename(f), datos: new Uint8Array(fs.readFileSync(f)) })));
    const dir = salida ? path.resolve(salida) : o.dir;
    fs.mkdirSync(dir, { recursive: true });
    const base = path.join(dir, o.nombre);
    /* antes de escribir nada: que no se pise ninguno por accidente */
    const ya = ['.boq', '.informe.txt'].concat(op('ddp') ? ['.ddp'] : []).filter(x => fs.existsSync(base + x));
    if (ya.length && !op('pisar')) throw new Error(`ya existe ${base + ya.join(' y ' + base)} (use --pisar para reemplazarlo)`);
    const escribir = (ext, datos) => {
      fs.writeFileSync(base + ext, datos);
    };
    escribir('.boq', MOTOR.serializar());
    escribir('.informe.txt', '\ufeff' + informe(s));
    let ddp = '';
    if (op('ddp')) {
      const e = await EXPORTADOR.ddp({ proyecto: MOTOR.proyecto() });
      if (e.datos) { escribir('.ddp', e.datos); ddp = ' + .ddp'; } else ddp = ' (sin .ddp: ' + e.errores.join(' · ') + ')';
    }
    console.log(`✓ ${o.nombre}: ${s.items} ítems, ${nf(s.totalRecalculado)} Bs, ${s.avisos.length} aviso(s) → ${base}.boq${ddp}`);
  } catch (e) { malas++; console.log(`✗ ${o.nombre}: ${e.message}`); }
}
process.exit(malas ? 1 : 0);
