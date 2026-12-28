/* =========================================================================
   OpenBOQ — reportes imprimibles (formularios B-1, B-2, B-3 y otros)
   ========================================================================= */
'use strict';

const REP = (() => {

  /* Presentación de los reportes: la de los impresos de PRESCOM —el formato
     que conocen quienes revisan presupuestos—. Blanco y negro, título
     centrado, cabecera del proyecto en dos columnas, tabla con un solo marco
     en el encabezado, módulos en franja gris con «>», y «Pág. N de M» al pie.
     El reporte se arma en hojas de verdad (ver `paginar`): cada una con su
     cabecera, su pie y su número, así lo que se ve es lo que se imprime. */
  const CSS = `
  <style>
    *{box-sizing:border-box}
    body{font-family:Arial,Helvetica,sans-serif;font-size:10.5px;color:#000;margin:0;background:#fff}
    .cred{font-size:8px;line-height:1.25;margin-bottom:6px}
    .cred b{font-size:11px}
    h1{font-size:17px;margin:4px 0 8px;text-align:center;font-weight:700;color:var(--c)}
    .datos{font-size:11px;margin:0 0 8px 0;line-height:1.45}
    .datos div{display:flex;justify-content:space-between;gap:16px}
    .datos span:last-child{text-align:right;white-space:nowrap}
    h2{font-size:11px;margin:12px 0 3px;background:#e6e6e6;padding:2px 5px;font-weight:700}
    table{border-collapse:collapse;width:100%;margin-bottom:6px}
    th{background:#fff;color:#000;border:1px solid var(--c);padding:2px 4px;font-size:var(--t);font-weight:700}
    td{border:0;padding:1px 4px;font-size:var(--t);vertical-align:top}
    td.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
    td.c{text-align:center}
    tr.g td{background:#ececec;font-weight:700}
    tr.mod td:first-child::before{content:"> "}
    tfoot td{background:#ececec;font-weight:700}
    .tot td,.tot{background:#ececec;color:#000;font-weight:700}
    .apu{margin-bottom:14px;border-top:1px solid #000;padding-top:4px}
    .apu h3{font-size:11px;margin:0 0 4px}
    .b2{border-top:0;padding-top:0}
    .itemcab{display:flex;justify-content:space-between;gap:12px;font-size:11px;margin:2px 0 6px}
    .apuT td{padding:1px 4px}
    .apuT td.frm{font-size:8.5px}
    .son{font-size:10.5px;margin:6px 0 0}
    .nota{font-size:9px;color:#333;margin:6px 0}
    .fuera{color:#a1281c;font-weight:700}
    .pie{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;padding-top:10px;font-size:8.5px;color:#555}
    .pie .num{white-space:nowrap;font-size:9px;color:#000}
    .firmas{padding-top:64px;display:flex;justify-content:space-around;gap:18px;font-size:10px;text-align:center}
    .firmas div{border-top:1px solid #000;padding-top:3px;width:200px}
    svg{width:100%;height:300px}
    /* la hoja: medidas reales, en --an y --al; el margen, en --mg */
    .hoja{position:relative;width:var(--an);height:var(--al);padding:var(--mg);background:#fff;overflow:hidden;text-rendering:geometricPrecision}
    .hoja .pie{position:absolute;left:var(--mg);right:var(--mg);bottom:var(--mg)}
    .cuerpo>:first-child{margin-top:0}
    table.fija{table-layout:fixed}
    table.ajustada td,table.ajustada th{padding-left:1px;padding-right:1px}
    #medir{position:absolute;left:-10000px;top:0;visibility:hidden;text-rendering:geometricPrecision}
    /* --- plantillas: solo cambian la apariencia, nunca los números --- */
    body{--c:#000;--ct:#fff;--t:10px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    body[data-letra="chica"]{--t:8.5px}
    body[data-letra="grande"]{--t:11.5px}
    body[data-estilo="institucional"] .cred{text-align:center;font-size:9px;border-bottom:2px solid var(--c);padding-bottom:5px}
    body[data-estilo="institucional"] .cred b{font-size:13px;color:var(--c)}
    body[data-estilo="institucional"] h1{font-size:15px}
    body[data-estilo="institucional"] th{background:var(--c);color:var(--ct)}
    body[data-estilo="institucional"] table td{border:1px solid #c4c9d1}
    body[data-estilo="empresa"] .cred{border-left:5px solid var(--c);padding:2px 0 2px 9px;font-size:9px}
    body[data-estilo="empresa"] .cred b{font-size:15px;color:var(--c)}
    body[data-estilo="empresa"] h1{text-align:left;font-size:16px;border-bottom:1px solid var(--c);padding-bottom:4px}
    body[data-estilo="empresa"] th{border:0;border-bottom:2px solid var(--c);color:var(--c)}
    body[data-estilo="empresa"] table td{border-bottom:1px solid #e2e5e9}
    body[data-estilo="empresa"] table tr.tot td{background:var(--c);color:var(--ct)}
    body[data-estilo="compacta"] h1{font-size:13px;margin:2px 0 4px}
    body[data-estilo="compacta"] .datos{font-size:9px;line-height:1.3;margin-bottom:4px}
    body[data-estilo="compacta"] td{padding:0 3px}
    body[data-estilo="compacta"] th{padding:1px 3px}
    body[data-estilo="compacta"] .apu{margin-bottom:8px}
    /* pantalla: hoja sobre fondo gris y barra de herramientas */
    @media screen{
      body{background:#8a8f96;padding:52px 0 24px}
      .barra{position:fixed;top:0;left:0;right:0;height:42px;display:flex;align-items:center;gap:10px;padding:0 14px;
        background:#2b2f36;color:#fff;font:13px Arial,sans-serif;z-index:5;box-shadow:0 1px 4px rgba(0,0,0,.4)}
      .barra .esp{flex:1}
      .barra button,.barra select{font:13px Arial,sans-serif;padding:5px 12px;border-radius:3px;border:1px solid #666;
        background:#40464f;color:#fff;cursor:pointer}
      .barra button.pri{background:#1a4b8c;border-color:#1a4b8c}
      .aviso-pdf{position:fixed;top:48px;right:14px;max-width:340px;background:#fff8e1;color:#222;border:1px solid #e0c060;
        border-radius:4px;padding:8px 10px;font:12px Arial,sans-serif;z-index:6;box-shadow:0 2px 8px rgba(0,0,0,.3)}
      #hojas{zoom:var(--z,1)}
      .hoja{margin:0 auto 18px;box-shadow:0 2px 12px rgba(0,0,0,.45)}
      .barra label{display:flex;align-items:center;gap:6px;white-space:nowrap}
      .barra input{width:54px;font:13px Arial,sans-serif;padding:4px 5px;border-radius:3px;border:1px solid #666;text-align:center}
      .barra .nav{padding:5px 9px}
      .barra .nav:disabled{opacity:.4;cursor:default}
      .panel{position:fixed;top:42px;right:0;bottom:0;width:310px;overflow:auto;background:#f4f5f7;color:#222;z-index:4;
        padding:12px 14px 24px;font:12.5px Arial,sans-serif;border-left:1px solid #5c6168}
      .panel[hidden]{display:none}
      body.con-panel{padding-right:310px}
      .panel h4{margin:16px 0 6px;font-size:13px}
      .panel h4:first-child{margin-top:0}
      .panel p{margin:0 0 6px;font-size:11.5px;color:#555;line-height:1.35}
      .panel label{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:5px 0}
      .panel textarea,.panel input[type=text]{width:100%;font:12.5px Arial,sans-serif;padding:5px 6px;border:1px solid #a9aeb6;
        border-radius:3px;background:#fff;color:#222}
      .panel select{font:12.5px Arial,sans-serif;padding:3px;width:176px}
      .panel button{font:12.5px Arial,sans-serif;padding:5px 9px;border:1px solid #a9aeb6;border-radius:3px;background:#fff;
        color:#222;cursor:pointer;text-align:left}
      .panel button:hover{border-color:#1a4b8c}
      .panel button.on{border-color:#1a4b8c;box-shadow:inset 0 0 0 1px #1a4b8c}
      .panel .modelos{display:grid;grid-template-columns:1fr 1fr;gap:6px}
      .panel .fila{display:flex;gap:6px;margin:5px 0}
      .panel .fila>:first-child{flex:1;min-width:0}
      .barra button:focus-visible,.panel :focus-visible{outline:2px solid #4b9bff;outline-offset:1px}
    }
    @media screen and (max-width:900px){
      body.con-panel{padding-right:0}
      .barra{height:auto;flex-wrap:wrap;padding:6px 8px;gap:6px}
      .barra>b{display:none}
      .panel{top:78px;width:min(310px,100%)}
      body{padding-top:86px}
    }
    @media print{
      .barra,.aviso-pdf,.panel,#medir{display:none}
      /* medio milímetro menos: el redondeo no debe agregar hojas en blanco */
      .hoja{height:calc(var(--al) - .5mm);break-after:page}
      .hoja:last-child{break-after:auto}
    }
  </style>
  <style id="tamHoja">@page{size:letter portrait;margin:0}</style>`;

  /* la cabecera del reporte que se está armando (la pone `encabezado`) */
  let CAB = null;

  /* ---------------- encabezado propio ----------------
     El bloque de arriba a la izquierda (en PRESCOM, el de ROMSOFT): cada
     persona pone el suyo —empresa o profesional, matrícula, teléfono,
     ciudad—. Es de quien imprime, no del proyecto: se guarda en este
     navegador y vale para todos los reportes. La primera línea va en negrita. */
  const CLAVE_MEMBRETE = 'openboq_membrete';
  const SALTO = String.fromCharCode(10);
  const MEMBRETE_DEF = ['OpenBOQ', 'Presupuestos de obra · software libre', 'openboq.pages.dev'].join(SALTO);
  /** Lee o guarda un texto de hasta 6 líneas. `null` vuelve al de fábrica;
      '' lo deja en blanco, que es una elección válida. */
  function textoGuardado(clave, def, nuevo) {
    if (nuevo === null) localStorage.removeItem(clave);
    else if (nuevo !== undefined) {
      const t = lineas(nuevo, 6).join(SALTO);
      if (t !== def) localStorage.setItem(clave, t); else localStorage.removeItem(clave);
    }
    const v = localStorage.getItem(clave);
    return v === null ? def : v;
  }
  const lineas = (t, n) => String(t).split(SALTO).map(x => x.trim()).filter(Boolean).slice(0, n);
  function membrete(nuevo) {
    try {
      return textoGuardado(CLAVE_MEMBRETE, MEMBRETE_DEF, nuevo);
    } catch (e) { return MEMBRETE_DEF; }
  }
  const membreteHTML = () => membrete().split(SALTO).map((l, i) => i ? esc(l) : '<b>' + esc(l) + '</b>').join('<br>');

  /* ---------------- pie de página editable ----------------
     Permite al usuario definir los campos "Elaborado / Revisado / Aprobado"
     y mantener "Generado con OpenBOQ" sin la hora. Se guarda en localStorage. */
  const CLAVE_PIE = 'openboq_pie';
  const PIE_DEF = ['Elaborado por:'].join(SALTO);
  function pie(nuevo) {
    try {
      return textoGuardado(CLAVE_PIE, PIE_DEF, nuevo);
    } catch (e) { return PIE_DEF; }
  }
  const pieHTML = () => (pie() ? pie().split(SALTO).map(l => esc(l)).join('<br>') + '<br>' : '') + 'Generado con OpenBOQ';

  /* ---------------- plantillas ----------------
     Una plantilla es la apariencia del reporte: estilo, letra, hoja,
     orientación y firmas. Las de fábrica no tocan el encabezado ni el pie que
     ya escribió la persona; las propias guardan también esos textos.

     LAS PROPIAS SON DE LA CUENTA. Con la sesión iniciada, cualquier edición
     queda en una plantilla personalizada —la que está en uso, o una nueva si
     se partió de una de fábrica— y se copia al Drive de esa cuenta. Sin
     cuenta se puede cambiar todo e imprimir, pero no guardar plantillas: el
     diseño vale mientras dure la pestaña (sessionStorage). */
  const CLAVE_DISENO = 'openboq_reporte_diseno', CLAVE_PLANTILLAS = 'openboq_plantillas_';
  const ARCHIVO_PLANTILLAS = 'Plantillas de reportes.json', TOPE_PLANTILLAS = 20;
  const PLANTILLAS = [
    { id: 'clasica', n: 'Clásica', color: '#000000', letra: 'normal', firmas: [] },
    { id: 'institucional', n: 'Institucional', color: '#1f3864', letra: 'normal',
      firmas: ['Elaborado por', 'Revisado por', 'Aprobado por'] },
    { id: 'empresa', n: 'Empresa', color: '#0b5f55', letra: 'normal', firmas: ['Representante legal'] },
    { id: 'compacta', n: 'Compacta', color: '#000000', letra: 'chica', firmas: [] }
  ];
  /* papel: el número con que lo conoce Excel; medidas en mm, en vertical */
  const HOJAS_PAPEL = {
    letter: { n: 'Carta', papel: 1, an: 215.9, al: 279.4 },
    A4: { n: 'A4', papel: 9, an: 210, al: 297 },
    legal: { n: 'Oficio', papel: 5, an: 215.9, al: 355.6 }
  };
  const DISENO_DEF = { estilo: 'clasica', letra: 'normal', hoja: 'letter', orient: 'portrait', firmas: [], propia: '' };
  const esId = v => typeof v === 'string' && /^[\w-]{1,40}$/.test(v);
  /** Lo guardado se trata como dato ajeno: solo pasan valores conocidos. El
      color no se elige: es el de la plantilla. */
  function sanearDiseno(x) {
    const o = x && typeof x === 'object' ? x : {}, de = (v, L, d) => L.indexOf(v) >= 0 ? v : d;
    const estilo = de(o.estilo, PLANTILLAS.map(p => p.id), 'clasica');
    return {
      estilo, color: PLANTILLAS.find(p => p.id === estilo).color,
      letra: de(o.letra, ['chica', 'normal', 'grande'], 'normal'),
      hoja: de(o.hoja, Object.keys(HOJAS_PAPEL), 'letter'),
      orient: de(o.orient, ['portrait', 'landscape'], 'portrait'),
      firmas: Array.isArray(o.firmas) ? lineas(o.firmas.join(SALTO), 4) : [],
      propia: esId(o.propia) ? o.propia : ''          // la plantilla personalizada en uso
    };
  }
  /** La cuenta con la sesión iniciada, o null. */
  function cuenta() {
    try {
      const u = typeof NUBE !== 'undefined' && NUBE.usuario ? NUBE.usuario() : null;
      return u && u.id ? u : null;
    } catch (e) { return null; }
  }
  let disenoMemoria = null;                // respaldo si el navegador no deja guardar
  function diseno(nuevo) {
    const u = cuenta(), clave = CLAVE_DISENO + (u ? '_' + u.id : '');
    if (nuevo !== undefined) {
      disenoMemoria = sanearDiseno(nuevo || DISENO_DEF);
      try { (u ? localStorage : sessionStorage).setItem(clave, JSON.stringify(disenoMemoria)); } catch (e) { }
    }
    try {
      /* quien entra a su cuenta sigue con lo que ya había ajustado sin ella */
      const t = (u && localStorage.getItem(clave)) || sessionStorage.getItem(CLAVE_DISENO);
      if (t) return sanearDiseno(JSON.parse(t));
    } catch (e) { }
    return sanearDiseno(disenoMemoria || DISENO_DEF);
  }

  /* --- la caja de plantillas propias: { lista, borradas } ---
     Cada una lleva su hora de modificación (`t`), y las borradas dejan su
     marca: es lo que permite juntar lo de este equipo con lo del Drive sin
     pisar cambios hechos en otro ni resucitar lo que se borró. */
  function sanearCaja(x) {
    const o = x && typeof x === 'object' ? x : {}, vistas = {}, borradas = {};
    (Array.isArray(o.lista) ? o.lista : []).slice(0, 100).forEach(p => {
      if (p && esId(p.id) && p.n) vistas[p.id] = {
        id: p.id, n: String(p.n).slice(0, 40), t: Number(p.t) || 0, diseno: sanearDiseno(p.diseno),
        membrete: String(p.membrete || '').slice(0, 1000), pie: String(p.pie || '').slice(0, 1000)
      };
    });
    Object.keys(o.borradas && typeof o.borradas === 'object' ? o.borradas : {}).filter(esId).sort().slice(-100)
      .forEach(k => { borradas[k] = Number(o.borradas[k]) || 0; });
    return { lista: Object.keys(vistas).sort().map(k => vistas[k]).filter(p => !(borradas[p.id] >= p.t)), borradas };
  }
  function caja(nueva) {
    const u = cuenta(); if (!u) return sanearCaja(null);
    try {
      if (nueva) localStorage.setItem(CLAVE_PLANTILLAS + u.id, JSON.stringify(sanearCaja(nueva)));
      return sanearCaja(JSON.parse(localStorage.getItem(CLAVE_PLANTILLAS + u.id)));
    } catch (e) { return sanearCaja(null); }
  }
  const misPlantillas = () => caja().lista;
  /** Junta dos cajas: de cada plantilla queda la versión más reciente. */
  function fusionarCajas(a, b) {
    const por = {}, borradas = Object.assign({}, a.borradas);
    a.lista.concat(b.lista).forEach(p => { if (!por[p.id] || p.t > por[p.id].t) por[p.id] = p; });
    Object.keys(b.borradas).forEach(k => { borradas[k] = Math.max(borradas[k] || 0, b.borradas[k]); });
    return sanearCaja({ lista: Object.keys(por).map(k => por[k]), borradas });
  }

  /** Guarda el diseño actual como plantilla propia. Con `id` actualiza esa;
      sin él, crea una. Devuelve la plantilla, o null si no se pudo. */
  function guardarPropia(id, nombre) {
    if (!cuenta()) return null;
    const C = caja(), vieja = C.lista.find(p => p.id === id);
    if (!vieja && C.lista.length >= TOPE_PLANTILLAS) return null;
    let n = String(nombre || (vieja && vieja.n) || '').trim().slice(0, 40);
    for (let k = 1; !n; k++) {
      const t = 'Personalizada' + (k > 1 ? ' ' + k : '');
      if (!C.lista.some(p => p.n === t)) n = t;
    }
    const p = {
      id: vieja ? id : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8),
      n, t: Math.max(Date.now(), vieja ? vieja.t + 1 : 0), membrete: membrete(), pie: pie()
    };
    p.diseno = Object.assign(diseno(), { propia: p.id });
    C.lista = C.lista.filter(x => x.id !== p.id).concat(p);
    if (!caja(C).lista.some(x => x.id === p.id)) return null;
    diseno(p.diseno);
    pedirSincro();
    return p;
  }
  /** Se llama después de cada edición hecha a mano. */
  const registrarCambio = () => {
    const id = diseno().propia;
    return guardarPropia(misPlantillas().some(p => p.id === id) ? id : '');
  };
  function usarPropia(id) {
    const p = misPlantillas().find(x => x.id === id); if (!p) return;
    diseno(Object.assign({}, p.diseno, { propia: id })); membrete(p.membrete); pie(p.pie);
  }
  function borrarPropia(id) {
    const C = caja(), p = C.lista.find(x => x.id === id); if (!p) return;
    C.borradas[id] = Math.max(Date.now(), p.t);
    C.lista = C.lista.filter(x => x.id !== id);
    caja(C);
    if (diseno().propia === id) diseno(Object.assign(diseno(), { propia: '' }));
    pedirSincro();
  }

  /* --- copia en el Drive de la cuenta ---
     Corre sola y nunca abre la ventana de permiso: esa necesita un clic en la
     ventana principal. Sin Drive conectado las plantillas quedan en este
     equipo, y suben la próxima vez que se abra un reporte con el Drive listo. */
  let relojSincro = 0, sincroEnCurso = null, estadoDrive = '';
  const oyentes = new Set();               // las ventanas de reportes abiertas
  const contar = e => { estadoDrive = e; oyentes.forEach(fn => { try { fn(); } catch (x) { oyentes.delete(fn); } }); };
  const driveListo = () => typeof DRIVE !== 'undefined' && DRIVE.hay() && DRIVE.estado().autorizado;
  function pedirSincro() {
    clearTimeout(relojSincro);
    if (cuenta()) relojSincro = setTimeout(sincronizar, 2000);
  }
  function sincronizar() {
    const u = cuenta();
    if (!u) return Promise.resolve(false);
    if (!driveListo()) { contar('sin-drive'); return Promise.resolve(false); }
    if (sincroEnCurso) return sincroEnCurso.then(sincronizar);
    const op = { auth: { correo: u.email } };
    sincroEnCurso = (async () => {
      try {
        contar('subiendo');
        const ya = await DRIVE.buscar(ARCHIVO_PLANTILLAS, op);
        const alla = sanearCaja(ya ? await DRIVE.leer(ya.id, op) : null);
        const enUso = () => misPlantillas().find(p => p.id === diseno().propia);
        const antes = enUso(), junto = caja(fusionarCajas(caja(), alla)), ahora = enUso();
        if (antes && ahora && ahora.t > antes.t) usarPropia(ahora.id);   // la editó en otro equipo
        if (JSON.stringify(junto) !== JSON.stringify(alla))
          await DRIVE.escribir(ARCHIVO_PLANTILLAS, junto, { plantillas: junto.lista.length }, op);
        contar('al-dia');
        return true;
      } catch (e) { contar('error'); return false; }
      finally { sincroEnCurso = null; }
    })();
    return sincroEnCurso;
  }
  /** La aplicación dice acá qué hacer cuando desde un reporte se pide entrar
      a la cuenta o conectar el Drive. */
  let irACuenta = null;
  const alPedirCuenta = fn => { irACuenta = fn; };

  /** Pone una plantilla de fábrica. Las firmas se cambian solo si nadie
      escribió unas propias, y el «Elaborado por:» de fábrica del pie se quita
      cuando la plantilla ya trae ese renglón como firma. */
  function usarPlantilla(id) {
    const p = PLANTILLAS.find(x => x.id === id); if (!p) return;
    const d = diseno(), deFabrica = !d.firmas.length || PLANTILLAS.some(x => x.firmas.join() === d.firmas.join());
    diseno(Object.assign(d, { estilo: p.id, letra: p.letra, firmas: deFabrica ? p.firmas : d.firmas, propia: '' }));
    if (p.firmas.length && pie() === PIE_DEF) pie('');
    else if (!p.firmas.length && deFabrica && pie() === '') pie(null);
  }
  /** Letra blanca o negra, la que se lea sobre ese color. */
  const letraSobre = c => (parseInt(c.slice(1, 3), 16) * 299 + parseInt(c.slice(3, 5), 16) * 587 +
    parseInt(c.slice(5, 7), 16) * 114) / 1000 > 150 ? '#000000' : '#ffffff';
  /* «Ing. Ana Rojas | Supervisora»: la barra separa nombre y cargo */
  const partesFirma = l => l.split('|').map(x => x.trim()).filter(Boolean).slice(0, 2);
  const firmasHTML = () => diseno().firmas.map(l => '<div>' + partesFirma(l).map(esc).join('<br>') + '</div>').join('');

  function cabecera(titulo) {
    const P = MOTOR.proyecto();
    const lugar = P.ubicacion ? '&nbsp;&nbsp;&nbsp;Lugar: ' + esc(P.ubicacion) : '';
    return '<div class="cred">' + membreteHTML() + '</div>' +
      '<h1>' + esc(titulo) + '</h1><div class="datos">' +
      '<div><span>Proyecto: ' + esc(P.nombre) + '</span><span>Fecha: ' + fFecha(P.fecha) + '</span></div>' +
      '<div><span>Cliente: ' + esc(P.entidad || '—') + lugar + '</span><span>Tipo de cambio: ' +
      esc(P.tc) + ' · Moneda: ' + esc(P.moneda) + '</span></div></div>';
  }

  /* ---------------- armado de las hojas ----------------
     Reparte el reporte en hojas del tamaño elegido, cada una con su cabecera,
     su pie y su número. Primero se arma entero en `#medir`, con el ancho útil
     de la hoja, y se miden todas las piezas de una vez; después se mueven a
     las hojas. Una tabla se corta entre filas y repite sus títulos. */
  const PX = 96 / 25.4;                    // px de CSS por milímetro
  function paginar(d, cab, html, holgura) {
    const D = diseno(), H = HOJAS_PAPEL[D.hoja], echada = D.orient === 'landscape';
    const an = echada ? H.al : H.an, al = echada ? H.an : H.al, mg = D.estilo === 'compacta' ? 8 : 12;
    const medir = d.getElementById('medir'), destino = d.getElementById('hojas');
    const poner = (k, v) => d.body.style.setProperty(k, v + 'mm');
    poner('--an', an); poner('--al', al); poner('--mg', mg);
    d.getElementById('tamHoja').textContent = '@page{size:' + D.hoja + ' ' + D.orient + ';margin:0}';

    const firmas = firmasHTML();
    medir.style.width = (an - 2 * mg) + 'mm';
    medir.innerHTML = '<div class="cab">' + cab + '</div><div class="cuerpo">' + html +
      (firmas ? '<div class="firmas">' + firmas + '</div>' : '') + '</div><div class="pie"><span>' + pieHTML() +
      '</span><span class="num"></span></div>';
    const [cabEl, cuerpo, pieEl] = medir.children, caja = x => x.getBoundingClientRect();
    cabEl.querySelectorAll('.cred').forEach(x => { x.innerHTML = membreteHTML(); });

    /* Una tabla más ancha que la hoja (curva S de muchos meses) se achica. */
    const tablas = Array.from(cuerpo.querySelectorAll('table')), util = (an - 2 * mg) * PX;
    const letra = parseFloat(d.defaultView.getComputedStyle(d.body).getPropertyValue('--t')) || 10;
    tablas.forEach(t => {
      for (let k = 0, px = letra; k < 6 && caja(t).width > util + 1; k++) {
        t.classList.add('ajustada');
        px = Math.max(4, px * Math.min(0.95, util / caja(t).width));
        t.style.setProperty('--t', px.toFixed(2) + 'px');
      }
    });
    /* Anchos fijos: cada pedazo de la tabla tiene que salir con las mismas
       columnas que la tabla entera. */
    const anchos = tablas.map(t => {
      const filas = Array.from(t.rows), nc = r => Array.from(r.cells).reduce((a, c) => a + c.colSpan, 0);
      const max = filas.reduce((a, r) => Math.max(a, nc(r)), 0);
      const guia = filas.find(r => r.cells.length === max);
      return guia ? Array.from(guia.cells).map(c => caja(c).width) : null;
    });
    tablas.forEach((t, i) => {
      if (!anchos[i] || !anchos[i].some(Boolean)) return;
      const g = d.createElement('colgroup');
      anchos[i].forEach(a => { const c = d.createElement('col'); c.style.width = a + 'px'; g.appendChild(c); });
      t.insertBefore(g, t.firstChild); t.classList.add('fija');
    });

    /* Las piezas que no se parten, en orden, con su posición y los elementos
       que las envuelven (para rehacerlos en la hoja que les toque). */
    const U = [];
    const pieza = (el, cadena, mas) => {
      const r = caja(el);
      U.push(Object.assign({ el, cadena, top: r.top, bottom: r.bottom, repite: 0 }, mas));
    };
    const recorrer = (padre, cadena, sobra) => Array.from(padre.children).forEach(el => {
      if (el.matches('.apu')) {
        const r = caja(el), desde = U.length, dentro = el.firstElementChild;
        recorrer(el, cadena.concat(el), dentro ? caja(dentro).top - r.top : 0);
        if (!U[desde]) return;
        const ant = el.previousElementSibling;
        Object.assign(U[desde], { top: r.top, repite: 0, grupo: r.bottom, salto: el.matches('.b2') && !!ant && ant.matches('.b2') });
      } else if (el.matches('table') && el.rows.length > (el.tHead ? el.tHead.rows.length : 0)) {
        const r = caja(el), titulos = el.tHead ? caja(el.tHead).height : 0;
        let primera = true;
        Array.from(el.children).filter(x => x.matches('tbody,tfoot')).forEach(sec => Array.from(sec.rows).forEach(tr => {
          pieza(tr, cadena.concat(el, sec), { pega: tr.matches('.mod'), repite: titulos + sobra });
          if (primera) Object.assign(U[U.length - 1], { top: r.top, repite: sobra });
          primera = false;
        }));
      } else pieza(el, cadena, { pega: /^H\d$/.test(el.tagName), salto: el.matches('h2.salto'), repite: sobra });
    });
    recorrer(cuerpo, [], 0);

    const cabe = al * PX - 2 * mg * PX - caja(cabEl).height - caja(pieEl).height - holgura;
    const hojas = [];
    let hoja = null, inicio = 0, extra = 0, clones = null;
    const nueva = u => {
      hoja = d.createElement('section'); hoja.className = 'hoja';
      hoja.appendChild(cabEl.cloneNode(true));
      hoja.appendChild(d.createElement('div')).className = 'cuerpo';
      hoja.appendChild(pieEl.cloneNode(true));
      hojas.push(hoja); clones = new Map();
      inicio = u ? u.top : 0; extra = u ? u.repite : 0;
    };
    U.forEach((u, i) => {
      let j = i; while (U[j].pega && U[j + 1]) j++;      // un título no queda solo al final de la hoja
      const entra = fin => fin - inicio + extra <= cabe;
      if (!hoja || u.salto || !entra(U[j].bottom) ||
        (u.grupo && !entra(u.grupo) && u.grupo - u.top <= cabe)) nueva(u);
      let en = hoja.children[1];
      u.cadena.forEach(x => {
        if (!clones.has(x)) {
          const c = x.cloneNode(false);
          if (x.matches('table')) Array.from(x.children).filter(k => k.matches('colgroup,thead')).forEach(k => c.appendChild(k.cloneNode(true)));
          en.appendChild(c); clones.set(x, c);
        }
        en = clones.get(x);
      });
      en.appendChild(u.el);
    });
    if (!hoja) nueva(null);
    hojas.forEach((h, i) => { h.querySelector('.pie .num').textContent = 'Pág. ' + (i + 1) + ' de ' + hojas.length; });
    destino.replaceChildren.apply(destino, hojas);
    medir.innerHTML = '';
    /* si algo quedó pisando el pie, se rehace con más aire */
    const pisa = holgura < 60 && hojas.some(h => {
      const b = h.children[1].lastElementChild;
      return b && h.children[1].querySelectorAll('tr').length + h.children[1].children.length > 1 &&
        caja(b).bottom > caja(h.children[2]).top + 1;
    });
    return pisa ? paginar(d, cab, html, holgura + 18) : hojas.length;
  }

  /** Abre el reporte en una ventana aparte, con su barra (Excel, imprimir,
      PDF, hoja) y el panel de plantilla, encabezado y pie. Los botones se enganchan
      desde acá —no con onclick en el HTML— porque la ventana hereda la
      política de seguridad de la aplicación, que no deja correr código
      escrito adentro.
      @param {Function} [hojas] arma las hojas del mismo reporte para Excel */
  function abrir(titulo, html, hojas) {
    const P = MOTOR.proyecto();
    const w = window.open('', '_blank');
    if (!w) { alert('El navegador bloqueó la ventana emergente. Habilite las ventanas emergentes para este archivo.'); return; }
    const cab = CAB !== null ? cabecera(CAB) : '';
    CAB = null;
    const op = (v, t) => '<option value="' + v + '">' + t + '</option>';
    const cm = v => (v / 10).toFixed(1).replace('.', ',');
    w.document.write('<!doctype html><html lang="es"><head><meta charset="utf-8"><title>' +
      esc(titulo) + '</title>' + CSS + '</head><body>' +
      '<div class="barra"><b>' + esc(titulo) + '</b><span class="esp"></span>' +
      '<span id="repFormato"></span><button class="nav" id="hojaAnt" aria-label="Hoja anterior">◀</button>' +
      '<label>Hoja <input type="text" inputmode="numeric" id="hojaNum" aria-label="Ir a la hoja número"> de <b id="hojaTot">1</b></label>' +
      '<button class="nav" id="hojaSig" aria-label="Hoja siguiente">▶</button><span class="esp"></span>' +
      '<button id="repPanel" aria-expanded="false" aria-controls="panel">Plantilla, encabezado y pie</button>' +
      (hojas ? '<button id="repExcel">Descargar Excel</button>' : '') +
      '<button id="repImprimir">Imprimir</button><button class="pri" id="repPdf">Guardar en PDF</button>' +
      '<button id="repCerrar">Cerrar</button></div>' +
      '<aside class="panel" id="panel" aria-label="Plantilla, encabezado y pie" hidden>' +
      '<h4>Plantilla</h4><div class="modelos" id="modelos"></div>' +
      '<h4>Mis plantillas personalizadas</h4><div id="propias"></div>' +
      '<h4>Hoja y letra</h4>' +
      '<label>Tamaño <select id="repHoja">' + Object.keys(HOJAS_PAPEL).map(k => { const x = HOJAS_PAPEL[k];
        return op(k, x.n + ' (' + cm(x.an) + ' × ' + cm(x.al) + ' cm)'); }).join('') + '</select></label>' +
      '<label>Orientación <select id="repOrient">' + op('portrait', 'Vertical') + op('landscape', 'Horizontal') + '</select></label>' +
      '<label>Letra <select id="repLetra">' + op('chica', 'Chica') + op('normal', 'Normal') + op('grande', 'Grande') + '</select></label>' +
      '<h4>Encabezado</h4><p>Hasta 6 líneas: entidad, empresa o profesional, matrícula, teléfono. La primera va en negrita.</p>' +
      '<textarea id="txEnc" rows="4" aria-label="Encabezado"></textarea>' +
      '<h4>Pie de página</h4><p>Hasta 6 líneas. Se repite en cada hoja.</p>' +
      '<textarea id="txPie" rows="3" aria-label="Pie de página"></textarea>' +
      '<h4>Firmas</h4><p>Una por línea, hasta 4, al final del reporte. Para poner nombre y cargo: Nombre | Cargo.</p>' +
      '<textarea id="txFir" rows="3" aria-label="Firmas"></textarea>' +
      '<p style="margin-top:12px"><button id="repFabrica">Volver al diseño de OpenBOQ</button></p></aside>' +
      '<main id="hojas"></main><div id="medir" aria-hidden="true">' + cab + html + '</div></body></html>');
    w.document.close();
    const d = w.document;
    if (typeof d.getElementById !== 'function') return;
    const $d = id => d.getElementById(id);
    if (!$d('panel')) return;
    const al = (id, ev, fn) => $d(id).addEventListener(ev, fn);

    const avisar = (texto) => {
      const viejo = $d('avisoPdf'); if (viejo) viejo.remove();
      const a = d.createElement('div');
      a.id = 'avisoPdf'; a.className = 'aviso-pdf'; a.setAttribute('role', 'status');
      a.innerHTML = texto;
      d.body.appendChild(a);
      setTimeout(() => a.remove(), 9000);
    };

    /* --- en qué hoja se está, e ir a otra --- */
    let total = 1, actual = 1;
    const raiz = d.documentElement, BARRA = 50;
    const marcar = () => {
      if (d.activeElement !== $d('hojaNum')) $d('hojaNum').value = actual;
      $d('hojaTot').textContent = total;
      $d('hojaAnt').disabled = actual <= 1; $d('hojaSig').disabled = actual >= total;
    };
    const irA = n => {
      actual = Math.min(total, Math.max(1, Math.round(n) || 1));
      const h = $d('hojas').children[actual - 1];
      raiz.scrollTop = actual === 1 ? 0 : raiz.scrollTop + h.getBoundingClientRect().top - BARRA;
      marcar();
    };
    w.addEventListener('scroll', () => {
      const L = $d('hojas').children, medio = w.innerHeight * 0.4;
      let a = 0, b = L.length - 1;                      // la última que ya pasó la línea de lectura
      while (a < b) { const m = (a + b + 1) >> 1; if (L[m].getBoundingClientRect().top <= medio) a = m; else b = m - 1; }
      if (a + 1 !== actual) { actual = a + 1; marcar(); }
    }, { passive: true });
    al('hojaAnt', 'click', () => irA(actual - 1));
    al('hojaSig', 'click', () => irA(actual + 1));
    al('hojaNum', 'focus', e => e.target.select());
    const pedida = () => { const n = parseInt($d('hojaNum').value, 10); $d('hojaNum').value = actual; if (n) irA(n); $d('hojaNum').value = actual; };
    al('hojaNum', 'keydown', e => { if (e.key === 'Enter') { pedida(); e.target.select(); } });
    al('hojaNum', 'change', pedida);

    /* la hoja entra a lo ancho de la ventana; al imprimir va a tamaño real */
    const ajustarZoom = () => {
      const D = diseno(), H = HOJAS_PAPEL[D.hoja], ancho = (D.orient === 'landscape' ? H.al : H.an) * PX;
      const libre = raiz.clientWidth - ($d('panel').hidden || w.innerWidth <= 900 ? 0 : 310) - 16;
      d.body.style.setProperty('--z', libre > 0 ? Math.max(0.3, Math.min(1, libre / ancho)).toFixed(3) : 1);
    };
    w.addEventListener('resize', ajustarZoom);

    /* pinta el diseño y arma las hojas; los números no se vuelven a calcular */
    let relojPintar = 0;
    const pintar = () => {
      w.clearTimeout(relojPintar); relojPintar = 0;
      const D = diseno(), b = d.body, donde = actual, antes = total;
      b.dataset.estilo = D.estilo; b.dataset.letra = D.letra;
      b.style.setProperty('--c', D.color); b.style.setProperty('--ct', letraSobre(D.color));
      $d('repFormato').textContent = HOJAS_PAPEL[D.hoja].n + ' ' + (D.orient === 'landscape' ? 'horizontal' : 'vertical');
      total = paginar(d, cab, html, 6);
      ajustarZoom();
      if (donde > 1) irA(total === antes ? donde : donde / antes * total); else marcar();
    };
    /* Cambió solo el texto del encabezado o del pie: si ocupa el mismo alto se
       escribe en cada hoja, sin repartir de nuevo todo el reporte. */
    const retocar = () => {
      const L = $d('hojas').children, alto = () => ['.cab', '.pie'].map(q => L[0].querySelector(q).getBoundingClientRect().height.toFixed(1)).join();
      const poner = h => {
        h.querySelectorAll('.cred').forEach(x => { x.innerHTML = membreteHTML(); });
        h.querySelector('.pie').firstElementChild.innerHTML = pieHTML();
      };
      const antes = alto(); poner(L[0]);
      if (alto() !== antes) return false;
      Array.from(L).forEach(poner); relojPintar = 0;
      return true;
    };
    const alDia = () => { if (relojPintar) pintar(); };   // antes de imprimir

    /* pone en los controles lo que está guardado */
    const listar = () => {
      const D = diseno(), u = cuenta(), L = misPlantillas(), propia = L.some(p => p.id === D.propia) ? D.propia : '';
      const marca = si => ' aria-pressed="' + si + '"' + (si ? ' class="on"' : '');
      $d('modelos').innerHTML = PLANTILLAS.map(p =>
        '<button data-pl="' + p.id + '"' + marca(!propia && p.id === D.estilo) + '>' + p.n + '</button>').join('');
      if (!u) {
        $d('propias').innerHTML = '<p>Con su cuenta puede crear plantillas personalizadas: cada cambio de hoja, letra, encabezado, ' +
          'pie o firmas se guarda solo y se copia a su Google Drive.</p><p>Sin entrar puede cambiar e imprimir, pero no guardar plantillas.</p>' +
          '<div class="fila"><button disabled>＋ Nueva plantilla</button>' + (irACuenta ? '<button data-cuenta="1">Entrar con Google</button>' : '') + '</div>';
        return;
      }
      const est = driveListo() ? { subiendo: 'Guardando en su Drive…', 'al-dia': 'Guardadas en su Drive.',
        error: 'Guardadas en este equipo. No se pudo usar su Drive: se reintenta con el próximo cambio.' }[estadoDrive] || ''
        : 'Guardadas en este equipo. Conecte su Drive para tenerlas en su cuenta.';
      $d('propias').innerHTML = (L.length ? L.map(p => '<div class="fila" data-id="' + p.id + '"><button data-usar="1"' +
        marca(p.id === propia) + '>' + esc(p.n) + '</button><button data-nombre="1" aria-label="Cambiar nombre de ' + esc(p.n) +
        '" title="Cambiar nombre">✎</button><button data-borrar="1" aria-label="Borrar ' + esc(p.n) + '" title="Borrar">✕</button></div>').join('')
        : '<p>Cambie la hoja, la letra o los textos: se guarda sola como plantilla personalizada.</p>') +
        '<div class="fila"><button data-nueva="1">＋ Nueva plantilla con este diseño</button></div>' +
        (L.length ? '<p>' + est + '</p>' : '') +
        (!driveListo() && irACuenta ? '<button data-cuenta="1">Conectar mi Drive</button>' : '');
    };
    const llenar = () => {
      const D = diseno();
      $d('txEnc').value = membrete(); $d('txPie').value = pie(); $d('txFir').value = D.firmas.join(SALTO);
      $d('repHoja').value = D.hoja; $d('repOrient').value = D.orient; $d('repLetra').value = D.letra;
      listar();
    };
    const todo = () => { llenar(); pintar(); };

    const mostrarPanel = si => {
      $d('panel').hidden = !si; d.body.classList.toggle('con-panel', si);
      $d('repPanel').setAttribute('aria-expanded', String(si));
      ajustarZoom();
    };
    mostrarPanel(w.innerWidth > 1150);
    todo();
    al('repPanel', 'click', () => mostrarPanel($d('panel').hidden));

    /* una edición a mano: queda en la plantilla personalizada, si hay cuenta */
    const editado = () => {
      if (!registrarCambio() && cuenta() && misPlantillas().length >= TOPE_PLANTILLAS)
        avisar('Ya tiene ' + TOPE_PLANTILLAS + ' plantillas. Borre una para guardar este diseño.');
      if (!$d('propias').querySelector('input')) listar();
    };
    const cambiar = x => { diseno(Object.assign(diseno(), x)); editado(); pintar(); };
    const alEscribir = (id, fn) => al(id, 'input', e => {
      fn(e.target.value); editado();
      w.clearTimeout(relojPintar); relojPintar = w.setTimeout(() => { if (id === 'txFir' || !retocar()) pintar(); }, 250);
    });

    al('modelos', 'click', e => {
      const b = e.target.closest('[data-pl]'); if (!b) return;
      usarPlantilla(b.dataset.pl); todo();
    });
    al('propias', 'click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const fila = b.closest('[data-id]'), id = fila && fila.dataset.id;
      if (b.dataset.cuenta) { w.close(); window.focus(); irACuenta(); }
      else if (b.dataset.usar) { usarPropia(id); todo(); }
      else if (b.dataset.nueva) {
        const p = guardarPropia('');
        listar();
        if (p) renombrar(p.id);
        else avisar('No se pudo guardar. El máximo es ' + TOPE_PLANTILLAS + ' plantillas.');
      } else if (b.dataset.nombre) renombrar(id);
      else if (b.dataset.borrar && b.dataset.seguro) { borrarPropia(id); listar(); }
      else if (b.dataset.borrar) { b.dataset.seguro = '1'; b.textContent = '¿Borrar?'; }
    });
    /* el nombre se cambia ahí mismo, en su renglón */
    const renombrar = id => {
      const fila = $d('propias').querySelector('[data-id="' + id + '"]'), p = misPlantillas().find(x => x.id === id);
      if (!fila || !p) return;
      fila.innerHTML = '<input type="text" maxlength="40" aria-label="Nombre de la plantilla">';
      const i = fila.firstChild; let listo = false;
      i.value = p.n; i.focus(); i.select();
      const fin = guardar => {
        if (listo) return; listo = true;
        const C = caja(), q = C.lista.find(x => x.id === id), n = i.value.trim();
        if (guardar && q && n && n !== q.n) { q.n = n; q.t = Math.max(Date.now(), q.t + 1); caja(C); pedirSincro(); }
        listar();
      };
      i.addEventListener('keydown', e => { if (e.key === 'Enter') fin(true); else if (e.key === 'Escape') fin(false); });
      i.addEventListener('blur', () => fin(true));
    };

    alEscribir('txEnc', membrete);
    alEscribir('txPie', pie);
    alEscribir('txFir', t => diseno(Object.assign(diseno(), { firmas: t.split(SALTO) })));
    al('repHoja', 'change', e => cambiar({ hoja: e.target.value }));
    al('repOrient', 'change', e => cambiar({ orient: e.target.value }));
    al('repLetra', 'change', e => cambiar({ letra: e.target.value }));
    al('repFabrica', 'click', () => { diseno(null); membrete(null); pie(null); todo(); });

    /* lo que llegue del Drive (otro equipo, la misma cuenta) */
    let visto = JSON.stringify([diseno(), membrete(), pie()]);
    const alSincro = () => {
      if (w.closed) { oyentes.delete(alSincro); return; }
      if ($d('propias').querySelector('input')) return;
      const ya = JSON.stringify([diseno(), membrete(), pie()]);
      if (estadoDrive === 'subiendo') visto = ya;
      if (estadoDrive === 'al-dia' && ya !== visto && d.activeElement.tagName !== 'TEXTAREA') { visto = ya; todo(); }
      else listar();
    };
    oyentes.add(alSincro);
    sincronizar();

    al('repImprimir', 'click', () => { alDia(); w.focus(); w.print(); });
    /* El navegador no deja elegir el destino desde la página: se abre el
       mismo diálogo y se avisa qué tocar. El nombre del archivo sale del
       título de la ventana. */
    al('repPdf', 'click', () => {
      avisar('En el cuadro de impresión, en <b>Destino</b>, elija <b>Guardar como PDF</b> y pulse <b>Guardar</b>.');
      alDia();
      setTimeout(() => { w.focus(); w.print(); }, 350);
    });
    al('repCerrar', 'click', () => w.close());

    /* Las hojas se arman al abrir: si después se cambia el presupuesto en la
       otra ventana, el Excel sigue siendo el del reporte que se está viendo. */
    if (hojas) {
      const armadas = hojas(), nombre = nombreArchivo(P.nombre) + '_' + nombreArchivo(titulo) + '.xlsx';
      al('repExcel', 'click', () => {
        descargar(nombre, excelVestido(armadas), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        avisar('Excel generado: <b>' + esc(nombre) + '</b>. Búsquelo en sus descargas.');
      });
    }
  }

  /* Escapa TODO lo que puede romper el HTML, no solo los signos de mayor y
     menor. Las comillas importan tanto como ellos: esta misma funcion se usa
     dentro de atributos —`value="${esc(x)}"`— y un texto con una comilla
     doble cierra el atributo y deja poner otro, por ejemplo un `onmouseover`.
     El texto llega de un .boq que puede haber armado cualquiera y mandarlo
     por correo, asi que se trata como dato ajeno.

     La comilla simple va como `&#39;` y no como `&apos;`: es la unica de las
     cinco que el HTML antiguo no conoce por nombre. */
  const MAPA_ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = s => String(s === undefined || s === null ? '' : s)
    .replace(/[&<>"']/g, c => MAPA_ESC[c]);

  /** Anota el título del reporte; la cabecera la arma `abrir`, dentro del
      encabezado que se repite en cada hoja. Devuelve '' para que los
      reportes sigan escribiéndose igual que antes (`let h = encabezado(…)`). */
  function encabezado(sub) {
    CAB = sub;
    return '';
  }

  const f = (v, d) => MOTOR.fmt(MOTOR.conv(v), d);

  /* ---------------- B-1 · PRESUPUESTO GENERAL ---------------- */
  function b1() {
    const P = MOTOR.proyecto();
    let h = encabezado('FORMULARIO B-1 · PRESUPUESTO GENERAL DE LA OBRA');
    h += '<table><thead><tr><th style="width:34px">N°</th><th>DESCRIPCIÓN DE LA ACTIVIDAD</th>' +
      '<th style="width:46px">UND.</th><th style="width:70px">CANTIDAD</th>' +
      '<th style="width:82px">PRECIO UNIT.</th><th style="width:92px">PRECIO TOTAL</th></tr></thead><tbody>';
    /* total y subtotales como el programa de origen: MOTOR.totalGeneral */
    let n = 0;
    const gran = MOTOR.totalGeneral();
    P.modulos.forEach(m => {
      if (P.modulos.length > 1) h += '<tr class="g mod"><td colspan="6">' + esc(m.n) + '</td></tr>';
      m.items.forEach(it => {
        const a = MOTOR.analisis(it); n++;
        h += '<tr><td class="c">' + n + '</td><td>' + esc(it.desc) + '</td><td class="c">' + esc(it.und) +
          '</td><td class="n">' + MOTOR.fmt(it.cant, 2) + '</td><td class="n">' + f(a.pu) +
          '</td><td class="n">' + f(MOTOR.parcialGeneral(it)) + '</td></tr>';
      });
      if (P.modulos.length > 1)
        h += '<tr><td colspan="5" class="n">Subtotal ' + esc(m.n) + '</td><td class="n">' +
          f(MOTOR.subtotalGeneral(m)) + '</td></tr>';
    });
    h += '</tbody><tfoot><tr class="tot"><td colspan="5" class="n">TOTAL PRESUPUESTO (' + P.moneda + ')</td>' +
      '<td class="n">' + f(gran) + '</td></tr></tfoot></table>';
    h += '<p style="font-size:10px"><b>Son:</b> ' + literal(MOTOR.conv(gran)) + ' ' +
      (P.moneda === 'Bs' ? 'BOLIVIANOS' : 'DÓLARES AMERICANOS') + '.</p>';
    
    abrir('B-1 Presupuesto general', h, () => [hPresupuesto()]);
  }

  /* ---------------- B-2 · ANÁLISIS DE PRECIOS UNITARIOS ---------------- */
  function b2(unItem) {
    const P = MOTOR.proyecto();
    const lista = unItem ? [unItem] : P.modulos.flatMap(m => m.items);
    if (!lista.length) return alert('No hay ítems en el presupuesto.');
    let h = encabezado('Formulario B-2 · Análisis de precios unitarios');
    let n = 0;
    lista.forEach(it => {
      n++;
      const a = MOTOR.analisis(it);
      /* Con el formato oficial, la hoja de PRESCOM: letras A a Q y la fórmula
         de cada fila, un análisis por hoja y sin los huecos en blanco que deja
         el original entre secciones. */
      if (MOTOR.formatoEsOficial()) { h += b2Oficial(it, a, n, P); return; }
      h += '<div class="apu"><h3>ÍTEM N° ' + n + ' · ' + esc(it.desc) + '</h3>' +
        '<table><tr><td><b>Unidad:</b> ' + esc(it.und) + '</td><td><b>Cantidad:</b> ' +
        MOTOR.fmt(it.cant, 2) + '</td><td><b>Moneda:</b> ' + P.moneda + '</td>' +
        '<td><b>Precio unitario:</b> ' + f(a.pu) + '</td></tr></table>';
      h += '<table><thead><tr><th style="width:26px">N°</th><th>DESCRIPCIÓN</th><th style="width:46px">UND.</th>' +
        '<th style="width:76px">CANTIDAD</th><th style="width:80px">P. UNITARIO</th><th style="width:84px">COSTO TOTAL</th></tr></thead><tbody>';
      const bloque = (tit, arr, sub) => {
        h += '<tr class="g"><td colspan="6">' + tit + '</td></tr>';
        if (!arr.length) h += '<tr><td class="c">—</td><td colspan="5" style="color:#888">(sin insumos)</td></tr>';
        arr.forEach((x, k) => {
          h += '<tr><td class="c">' + (k + 1) + '</td><td>' + esc(x.ins.d) + '</td><td class="c">' + esc(x.ins.u) +
            '</td><td class="n">' + MOTOR.fmt(x.rend, 4) + '</td><td class="n">' + f(x.pu) +
            '</td><td class="n">' + f(x.parcial) + '</td></tr>';
        });
        h += '<tr><td colspan="5" class="n"><b>' + sub[0] + '</b></td><td class="n"><b>' + f(sub[1]) + '</b></td></tr>';
      };
      /* Con el formato oficial el B-2 sale exactamente como siempre: es la
         forma del DS 0181 y así se presenta. Con un formato propio no hay
         dónde intercalar filas que la aplicación no conoce, de modo que los
         tres grupos salen limpios y la cadena se imprime entera debajo. */
      if (MOTOR.formatoEsOficial()) {
        bloque('1. MATERIALES', a.grupos.M, ['TOTAL MATERIALES', a.mat]);
        bloque('2. MANO DE OBRA', a.grupos.O, ['SUBTOTAL MANO DE OBRA', a.mo]);
        h += fila('CARGAS SOCIALES (' + P.params.cargas + '% de mano de obra)', a.cargas);
        h += fila('IVA MANO DE OBRA (' + P.params.ivaMO + '%)', a.ivaMO);
        h += fila('<b>TOTAL MANO DE OBRA</b>', a.totalMO);
        bloque('3. EQUIPO, MAQUINARIA Y HERRAMIENTAS', a.grupos.E, ['SUBTOTAL EQUIPO Y MAQUINARIA', a.eq]);
        h += fila('HERRAMIENTAS MENORES (' + P.params.herr + '% de mano de obra)', a.herr);
        h += fila('<b>TOTAL EQUIPO, MAQUINARIA Y HERRAMIENTAS</b>', a.totalEQ);
        h += '<tr class="g"><td colspan="5" class="n">SUBTOTAL (1 + 2 + 3)</td><td class="n">' + f(a.subtotal) + '</td></tr>';
        h += fila('4. GASTOS GENERALES Y ADMINISTRATIVOS (' + P.params.gg + '%)', a.gg);
        h += fila('PARCIAL', a.parcial2);
        h += fila('5. UTILIDAD (' + P.params.util + '%)', a.util);
        h += fila('PARCIAL', a.parcial3);
        h += fila('6. IMPUESTOS IT (' + P.params.it + '%)', a.it);
      } else {
        bloque('1. MATERIALES', a.grupos.M, ['TOTAL MATERIALES', a.mat]);
        bloque('2. MANO DE OBRA', a.grupos.O, ['SUBTOTAL MANO DE OBRA', a.mo]);
        bloque('3. EQUIPO, MAQUINARIA Y HERRAMIENTAS', a.grupos.E, ['SUBTOTAL EQUIPO Y MAQUINARIA', a.eq]);
        (a.cadena || []).filter(x => x.k !== 'ent').slice(0, -1).filter(x => !x.vacia).forEach(x => {
          const t = x.i + '. ' + esc(x.n).toUpperCase() + ((x.k === 'pct' || x.k === 'imp') ? ' (' + x.pct + '%)' : '');
          h += fila(x.k === 'sum' ? '<b>' + t + '</b>' : t, MOTOR.r2(x.valor));
        });
      }
      /* Renglón que solo aparece en los ítems traídos de un .ddp cuyo precio
         unitario difiere del calculado por el redondeo del archivo de origen.
         Va a la vista para que el análisis siga sumando exactamente su precio
         unitario y cualquiera pueda seguir de dónde sale el centavo. */
      if (a.ajuste) h += fila('REDONDEO DEL ARCHIVO DE ORIGEN', a.ajuste);
      h += '<tr class="tot"><td colspan="5" class="n">TOTAL PRECIO UNITARIO (' + P.moneda + ')</td>' +
        '<td class="n">' + f(a.pu) + '</td></tr>';
      h += '</tbody></table></div>';
    });
    abrir('B-2 Análisis de precios unitarios', h, () => [hAnalisis(unItem)]);
  }
  const fila = (t, v) => '<tr><td colspan="5" class="n">' + t + '</td><td class="n">' + f(v) + '</td></tr>';

  /* Un análisis con la forma del B-2 de PRESCOM (formato oficial). */
  function b2Oficial(it, a, n, P) {
    const p = P.params, f4 = v => MOTOR.fmt(MOTOR.conv(v), 4), pc = v => MOTOR.fmt(v, 2) + '% de';
    let h = '<div class="apu b2"><div class="itemcab"><span><b>Ítem ' + n + ':</b> ' + esc(it.desc) + '</span>' +
      '<span>Unidad: ' + esc(it.und) + ' · Cantidad: ' + MOTOR.fmt(it.cant, 2) + '</span></div>';
    h += '<table class="apuT"><thead><tr><th style="width:24px">Nº</th><th style="width:18px">P.</th><th>Insumo / parámetro</th>' +
      '<th style="width:44px">Und.</th><th style="width:66px">Cant.</th><th style="width:70px">Unit. (' + esc(P.moneda) + ')</th>' +
      '<th style="width:62px"></th><th style="width:84px">Parcial (' + esc(P.moneda) + ')</th></tr></thead><tbody>';
    const sec = (l, t) => { h += '<tr><td></td><td class="c">' + l + '</td><td colspan="6">' + t + '</td></tr>'; };
    const ins = arr => arr.forEach((x, k) => {
      h += '<tr><td class="c">' + (k + 1) + '</td><td class="c">-</td><td>' + esc(x.ins.d) + '</td><td class="c">' + esc(x.ins.u) +
        '</td><td class="n">' + MOTOR.fmt(x.rend, 4) + '</td><td class="n">' + MOTOR.fmt(MOTOR.conv(x.pu), 3) +
        '</td><td></td><td class="n">' + f4(x.bruto) + '</td></tr>';
    });
    const par = (l, t, pct, form, v, g) => {
      h += '<tr' + (g ? ' class="g"' : '') + '><td></td><td class="c">' + l + '</td><td>' + t + '</td><td></td><td class="n">' +
        (pct === null ? '' : pc(pct)) + '</td><td></td><td class="n frm">' + form + '</td><td class="n">' + f4(v) + '</td></tr>';
    };
    sec('A', 'MATERIALES'); ins(a.grupos.M);
    par('D', 'TOTAL MATERIALES', null, '(A) =', a.matX, 1);
    sec('B', 'MANO DE OBRA'); ins(a.grupos.O);
    par('E', 'SUBTOTAL MANO DE OBRA', null, '(B) =', a.moX, 1);
    const cad = (a.cadena || []).map(x => x.valor);
    par('F', 'CARGAS SOCIALES', p.cargas, '(E) =', cad[3]);
    par('O', 'IMPUESTOS IVA', p.ivaMO, '(E+F) =', cad[4]);
    par('G', 'TOTAL MANO DE OBRA', null, '(E+F+O) =', cad[5], 1);
    sec('C', 'EQUIPO, MAQUINARIA Y HERRAMIENTAS'); ins(a.grupos.E);
    par('H', 'HERRAMIENTAS', p.herr, '(G) =', cad[6]);
    par('I', 'TOTAL EQUIPO, MAQUINARIA Y HERRAMIENTAS', null, '(C+H) =', cad[7], 1);
    par('J', 'SUB TOTAL', null, '(D+G+I) =', cad[8], 1);
    par('L', 'GASTOS GENERALES Y ADMINISTRATIVOS', p.gg, '(J) =', cad[9]);
    par('M', 'UTILIDAD', p.util, '(J+L) =', cad[11]);
    par('N', 'PARCIAL', null, '(J+L+M) =', cad[12], 1);
    par('P', 'IMPUESTOS IT', p.it, '(N) =', cad[13]);
    if (a.ajuste) par('', 'REDONDEO DEL ARCHIVO DE ORIGEN', null, '', a.ajuste);
    h += '<tr class="tot"><td></td><td class="c">Q</td><td>TOTAL PRECIO UNITARIO</td><td colspan="3"></td><td class="n frm">(N+P) =</td>' +
      '<td class="n">' + f4(cad[14] !== undefined && !a.ajuste ? cad[14] : a.pu) + '</td></tr>' +
      '<tr class="tot"><td></td><td></td><td>PRECIO ADOPTADO:</td><td colspan="4"></td><td class="n">' + f(a.pu) + '</td></tr>';
    h += '</tbody></table><p class="son">Son: ' + literal(MOTOR.conv(a.pu)) + ' ' +
      (P.moneda === 'Bs' ? 'Bolivianos' : 'Dólares americanos') + '</p></div>';
    return h;
  }

  /** Fecha del precio para los impresos: dd/mm/aaaa, o un guión si no la tiene. */
  function fFecha(v) {
    if (!v) return '—';
    const [a, m, d] = String(v).slice(0, 10).split('-');
    return (d && m && a) ? d + '/' + m + '/' + a : esc(v);
  }

  /* ---------------- B-3 · PRECIOS ELEMENTALES ---------------- */
  function b3() {
    const P = MOTOR.proyecto();
    /* Solo los insumos que entran en algún análisis. El B-3 es el resumen de
       lo que consume la obra; los que no participan en ningún ítem no aportan
       ni cantidad ni monto y, puesto al lado de otro presupuesto, solo suman
       renglones vacíos. La lista completa sigue estando en la pestaña
       INSUMOS. */
    const L = MOTOR.insumosEnUso();
    let h = encabezado('FORMULARIO B-3 · ANÁLISIS DE GASTOS GENERALES Y PRECIOS ELEMENTALES');
    const nom = { M: 'MATERIALES', O: 'MANO DE OBRA', E: 'EQUIPO, MAQUINARIA Y HERRAMIENTAS' };
    ['M', 'O', 'E'].forEach(t => {
      const g = L.filter(x => x.t === t);
      if (!g.length) return;
      h += '<h2>' + nom[t] + '</h2><table><thead><tr><th style="width:34px">N°</th><th>DESCRIPCIÓN DEL INSUMO</th>' +
        '<th style="width:60px">UNIDAD</th><th style="width:100px">PRECIO (' + P.moneda + ')</th>' +
        '<th style="width:78px">FECHA</th></tr></thead><tbody>';
      g.forEach((x, k) => {
        h += '<tr><td class="c">' + (k + 1) + '</td><td>' + esc(x.d) + '</td><td class="c">' + esc(x.u) +
          '</td><td class="n">' + f(x.p, Math.max(2, P.precision)) +
          '</td><td class="c">' + fFecha(x.f) + '</td></tr>';
      });
      h += '</tbody></table>';
    });
    
    abrir('B-3 Precios elementales', h, () => [hElementales()]);
  }

  /* ---------------- REQUERIMIENTO DE INSUMOS ---------------- */
  function insumos() {
    const P = MOTOR.proyecto();
    const L = MOTOR.requerimiento();
    if (!L.length) return alert('No hay insumos en el presupuesto.');
    const tot = L.reduce((s, x) => s + x.monto, 0);
    let h = encabezado('Desglose de insumos general');
    const nom = { M: 'MATERIALES', O: 'MANO DE OBRA', E: 'EQUIPO, MAQUINARIA Y HERRAMIENTAS' };
    let sec = 0;
    ['M', 'O', 'E'].forEach(t => {
      const g = L.filter(x => x.ins.t === t);
      if (!g.length) return;
      const st = g.reduce((s, x) => s + x.monto, 0);
      /* cada tipo en su hoja, como los desgloses de PRESCOM, pero con su
         subtotal y su peso en la obra (el original termina sin total) */
      h += '<h2' + (sec++ ? ' class="salto"' : '') + '>Desglose de insumos general: ' + nom[t] + '</h2><table><thead><tr><th style="width:34px">N°</th><th>INSUMO</th>' +
        '<th style="width:50px">UND.</th><th style="width:90px">CANTIDAD</th><th style="width:80px">P. UNIT.</th>' +
        '<th style="width:92px">MONTO</th><th style="width:56px">% OBRA</th></tr></thead><tbody>';
      g.forEach((x, k) => {
        h += '<tr><td class="c">' + (k + 1) + '</td><td>' + esc(x.ins.d) + '</td><td class="c">' + esc(x.ins.u) +
          '</td><td class="n">' + MOTOR.fmt(x.cant, 3) + '</td><td class="n">' + f(x.p) +
          '</td><td class="n">' + f(x.monto) + '</td><td class="n">' +
          (tot ? (x.monto / tot * 100).toFixed(2) : '0.00') + '</td></tr>';
      });
      h += '</tbody><tfoot><tr><td colspan="5" class="n">SUBTOTAL ' + nom[t] + '</td><td class="n">' +
        f(st) + '</td><td class="n">' + (tot ? (st / tot * 100).toFixed(2) : '0.00') + '</td></tr></tfoot></table>';
    });
    h += '<table><tr class="tot"><td class="n" style="width:70%">COSTO DIRECTO TOTAL DE INSUMOS (' + P.moneda + ')</td>' +
      '<td class="n">' + f(tot) + '</td></tr></table>';
    abrir('Requerimiento de insumos', h, () => [hInsumosGeneral()]);
  }

  /* ---------------- CÓMPUTOS MÉTRICOS ---------------- */
  function computos() {
    const P = MOTOR.proyecto();
    let h = encabezado('PLANILLA DE CÓMPUTOS MÉTRICOS');
    let n = 0, hay = false;
    P.modulos.forEach(m => m.items.forEach(it => {
      n++;
      if (!it.computos || !it.computos.length) return;
      hay = true;
      h += '<h2>ÍTEM ' + n + ' · ' + esc(it.desc) + ' (' + esc(it.und) + ')</h2>';
      h += '<table><thead><tr><th>DESCRIPCIÓN / UBICACIÓN</th><th style="width:56px">N° VECES</th>' +
        '<th style="width:62px">LARGO (m)</th><th style="width:62px">ANCHO (m)</th>' +
        '<th style="width:62px">ALTO/ESP. (m)</th><th style="width:62px">ÁREA (m²)</th>' +
        '<th style="width:66px">VOLUMEN (m³)</th>' +
        '<th style="width:86px">PARCIAL</th></tr></thead><tbody>';
      const md = v => (Number(v) ? MOTOR.fmt(v, 2) : '');   // las medidas vacías quedan en blanco
      it.computos.forEach(c => {
        h += '<tr><td>' + esc(c.d) + '</td><td class="n">' + MOTOR.fmt(c.n || 0, 2) + '</td><td class="n">' +
          md(c.l) + '</td><td class="n">' + md(c.a) + '</td><td class="n">' + md(c.h) + '</td><td class="n">' +
          md(c.ar) + '</td><td class="n">' + md(c.vo) + '</td><td class="n">' +
          MOTOR.fmt(MOTOR.parcialComputo(c), 3) + '</td></tr>';
      });
      h += '</tbody><tfoot><tr><td colspan="7" class="n">TOTAL ' + esc(it.und) + '</td><td class="n">' +
        MOTOR.fmt(MOTOR.totalComputos(it), 3) + '</td></tr></tfoot></table>';
    }));
    if (!hay) return alert('Todavía no se cargaron cómputos métricos en ningún ítem.');
    abrir('Cómputos métricos', h, () => [hComputos()]);
  }

  /* ---------------- RESUMEN POR MÓDULOS ---------------- */
  function resumen() {
    const P = MOTOR.proyecto();
    /* los mismos subtotales y total que el B-1 (MOTOR.totalGeneral) */
    const tot = MOTOR.totalGeneral();
    let h = encabezado('RESUMEN DEL PRESUPUESTO POR MÓDULOS');
    h += '<table><thead><tr><th style="width:40px">N°</th><th>MÓDULO</th><th style="width:60px">ÍTEMS</th>' +
      '<th style="width:120px">MONTO (' + P.moneda + ')</th><th style="width:70px">%</th></tr></thead><tbody>';
    P.modulos.forEach((m, k) => {
      const t = MOTOR.subtotalGeneral(m);
      h += '<tr><td class="c">' + (k + 1) + '</td><td>' + esc(m.n) + '</td><td class="c">' + m.items.length +
        '</td><td class="n">' + f(t) + '</td><td class="n">' + (tot ? (t / tot * 100).toFixed(2) : '0.00') + '</td></tr>';
    });
    h += '</tbody><tfoot><tr class="tot"><td colspan="3" class="n">TOTAL</td><td class="n">' + f(tot) +
      '</td><td class="n">100.00</td></tr></tfoot></table>';
    
    abrir('Resumen por módulos', h, () => [hModulos()]);
  }

  /* ---------------- RESUMEN GENERAL POR PARÁMETRO ----------------
     El mismo de la hoja «Resumen general» del Excel (MOTOR.resumenParametros,
     columna exacta): fila por fila de la cadena del B-2, por su cantidad. */
  function filasParametros() {
    const ex = MOTOR.resumenParametros('exacto');
    const LETRA = ['A', 'B', 'C'];
    let ent = 0;
    const sobre = x => (x.sobre || []).map((n, j) => (Number(n) < 0 ? (j ? ' − ' : '−') : (j ? ' + ' : '')) +
      'Nº' + Math.abs(Number(n))).join('');
    const filas = ex.filas.filter(x => x.k === 'ent' || x.k === 'sum' || x.parametro).map(x => ({
      i: x.i, n: x.n + (x.pct !== null ? ' (' + x.pct + '%)' : ''), sub: x.k === 'sum', monto: x.monto, inc: x.inc,
      formula: x.k === 'ent' ? LETRA[ent++] || '' : x.k === 'sum' ? 'subtotal: ' + sobre(x)
        : x.pct + ' % × (' + sobre(x) + ')' + (x.k === 'imp' ? ' ÷ (1 − impuestos sobre el precio final)' : '')
    }));
    return { ex, filas };
  }
  function parametros() {
    const P = MOTOR.proyecto();
    const { ex, filas } = filasParametros();
    const pc = v => (ex.total ? v / ex.total * 100 : 0).toFixed(2);
    let h = encabezado('Resumen general por parámetro');
    h += '<table><thead><tr><th style="width:30px">Nº</th><th>Parámetro</th><th style="width:30%">Fórmula</th>' +
      '<th style="width:110px">Monto (' + esc(P.moneda) + ')</th><th style="width:56px">Inc. %</th></tr></thead><tbody>';
    filas.forEach(x => {
      h += '<tr' + (x.sub ? ' class="g"' : '') + '><td class="c">' + x.i + '</td><td>' + esc(x.n) + '</td><td>' +
        esc(x.formula) + '</td><td class="n">' + f(x.monto) + '</td><td class="n">' + x.inc.toFixed(2) + '</td></tr>';
    });
    h += '</tbody><tfoot>' +
      '<tr><td></td><td colspan="2">Suma de los parámetros (sin subtotales)</td><td class="n">' + f(ex.suma) +
      '</td><td class="n">' + pc(ex.suma) + '</td></tr>' +
      '<tr><td></td><td>Diferencia por redondeo del precio unitario</td><td>Σ P.U. redondeado × cant. − suma de parámetros</td>' +
      '<td class="n">' + f(ex.redondeo) + '</td><td class="n">' + pc(ex.redondeo) + '</td></tr>' +
      '<tr><td></td><td colspan="2">Total presupuesto:</td><td class="n">' + f(ex.total) + '</td><td class="n">100.00</td></tr>' +
      '</tfoot></table>';
    
    abrir('Resumen general por parámetro', h, () => [hResumenGeneral()]);
  }

  /* ---------------- COSTOS DIRECTOS E INDIRECTOS ----------------
     Criterio (decisión de Alvaro, 22/10/2026, sobre el material de
     Ingeniería de Costos de la maestría, Temas 4 y 5): costo directo =
     materiales + mano de obra con sus cargas sociales + equipo, maquinaria y
     herramientas menores. Costo indirecto = gastos generales + utilidad +
     IMPUESTOS, y los impuestos son el IT y el IVA de la mano de obra. Por eso
     el costo directo es el «subtotal» del B-2 MENOS el IVA. El criterio del
     Formulario B-2 (IVA dentro de la mano de obra) se muestra como variante.

     Cada fila de la cadena del B-2 se clasifica por su NOMBRE, no por su
     posición: así sirve también con un formato de incidencias propio. Se
     suma fila × cantidad sin redondear, como la columna exacta del resumen
     por parámetro; la diferencia con el B-1 es el redondeo del P.U. */
  function claseFila(x, ent) {
    const n = MOTOR.norm ? MOTOR.norm(x.n).toLowerCase() : String(x.n).toLowerCase();
    if (x.k === 'ent') return ['mat', 'mo', 'eq'][ent] || 'otroD';
    if (x.k === 'sum' || x.vacia) return null;
    if (/gastos? generales/.test(n)) return 'gg';
    if (/utilidad/.test(n)) return 'util';
    if (/\biva\b/.test(n)) return 'iva';
    if (/impuesto|transacciones|\bi\.?\s?t\b/.test(n)) return 'it';
    if (/cargas|beneficios sociales/.test(n)) return 'cargas';
    if (/herramienta/.test(n)) return 'herr';
    return 'otroD';
  }
  const DIRECTOS = ['mat', 'mo', 'cargas', 'eq', 'herr', 'otroD'];
  const INDIRECTOS = ['gg', 'util', 'it', 'iva'];

  function desgloseCostos() {
    const P = MOTOR.proyecto();
    const cero = () => ({ mat: 0, mo: 0, cargas: 0, iva: 0, eq: 0, herr: 0, otroD: 0, gg: 0, util: 0, it: 0, b1: 0 });
    const pct = {};
    const mods = P.modulos.map(m => {
      const s = cero();
      m.items.forEach(it => {
        const a = MOTOR.analisis(it), q = Number(it.cant) || 0;
        let ent = 0;
        (a.cadena || []).forEach(x => {
          const c = claseFila(x, x.k === 'ent' ? ent++ : ent);
          if (!c) return;
          s[c] += (Number(x.valor) || 0) * q;
          if (x.pct !== null && x.pct !== undefined && x.k !== 'ent' && pct[c] === undefined) pct[c] = Number(x.pct);
        });
        s.b1 += MOTOR.parcialGeneral(it);
      });
      return { n: m.n, s };
    });
    const t = cero();
    mods.forEach(x => Object.keys(t).forEach(k => { t[k] += x.s[k]; }));
    const cd = s => DIRECTOS.reduce((v, k) => v + s[k], 0);
    const ci = s => INDIRECTOS.reduce((v, k) => v + s[k], 0);
    const total = MOTOR.totalGeneral();
    /* con ítems que conservan el P.U. de un archivo importado, la diferencia
       no es solo redondeo: incluye lo que ese precio difiere de su análisis */
    const deArchivo = MOTOR.conPuDeArchivo ? MOTOR.conPuDeArchivo().conAjuste : 0;
    const etiqueta = deArchivo ? 'Diferencia por redondeo y por ' + deArchivo + ' P.U. del archivo de origen'
      : 'Diferencia por redondeo del precio unitario';
    return { P, mods, t, cd, ci, pct, total, redondeo: MOTOR.r2(total - cd(t) - ci(t)), etiqueta };
  }

  const pctTxt = (D, k) => D.pct[k] !== undefined ? ' (' + D.pct[k] + '%)' : '';
  const porc = (v, base) => (base ? v / base * 100 : 0).toFixed(2);

  function directos() {
    const D = desgloseCostos(), { P, t } = D;
    const CD = D.cd(t);
    if (!CD) return alert('El presupuesto todavía no tiene costos.');
    const mo = s => s.mo + s.cargas, eq = s => s.eq + s.herr;
    let h = encabezado('Resumen de costos directos');
    h += '<h2>Composición del costo directo</h2>';
    h += '<table><thead><tr><th style="width:30px">Nº</th><th>Componente</th><th style="width:120px">Monto (' + esc(P.moneda) +
      ')</th><th style="width:80px">% del C.D.</th><th style="width:90px">% del presupuesto</th></tr></thead><tbody>';
    const r = (n, txt, v, g) => '<tr' + (g ? ' class="g"' : '') + '><td class="c">' + n + '</td><td>' + txt + '</td><td class="n">' +
      f(v) + '</td><td class="n">' + porc(v, CD) + '</td><td class="n">' + porc(v, D.total) + '</td></tr>';
    h += r(1, 'Materiales', t.mat);
    h += r(2, 'Mano de obra', t.mo);
    h += r(3, 'Cargas sociales' + pctTxt(D, 'cargas'), t.cargas);
    h += r(4, 'Total mano de obra (2 + 3)', mo(t), 1);
    h += r(5, 'Equipo y maquinaria', t.eq);
    h += r(6, 'Herramientas menores' + pctTxt(D, 'herr'), t.herr);
    h += r(7, 'Total equipo, maquinaria y herramientas (5 + 6)', eq(t), 1);
    if (Math.abs(t.otroD) >= 0.005) h += r(8, 'Otros costos directos del formato propio', t.otroD);
    h += '</tbody><tfoot><tr><td></td><td>COSTO DIRECTO TOTAL (1 + 4 + 7)</td><td class="n">' + f(CD) +
      '</td><td class="n">100.00</td><td class="n">' + porc(CD, D.total) + '</td></tr></tfoot></table>';

    h += '<h2>Costo directo por módulo</h2>';
    h += '<table><thead><tr><th style="width:30px">Nº</th><th>Módulo</th><th style="width:96px">Materiales</th>' +
      '<th style="width:96px">Mano de obra</th><th style="width:96px">Equipo y herram.</th><th style="width:104px">Costo directo</th>' +
      '<th style="width:56px">%</th></tr></thead><tbody>';
    D.mods.forEach((m, k) => {
      const c = D.cd(m.s);
      h += '<tr><td class="c">' + (k + 1) + '</td><td>' + esc(m.n) + '</td><td class="n">' + f(m.s.mat) + '</td><td class="n">' +
        f(mo(m.s)) + '</td><td class="n">' + f(eq(m.s) + m.s.otroD) + '</td><td class="n">' + f(c) + '</td><td class="n">' +
        porc(c, CD) + '</td></tr>';
    });
    h += '</tbody><tfoot><tr><td></td><td>TOTAL</td><td class="n">' + f(t.mat) + '</td><td class="n">' + f(mo(t)) +
      '</td><td class="n">' + f(eq(t) + t.otroD) + '</td><td class="n">' + f(CD) + '</td><td class="n">100.00</td></tr></tfoot></table>';
    h += '<p class="nota">Costo directo: materiales, mano de obra con sus cargas sociales, y equipo con las herramientas ' +
      'menores. El IVA de la mano de obra (' + f(t.iva) + ') es un impuesto y va en los costos indirectos. Con el criterio ' +
      'del Formulario B-2, que lo deja dentro de la mano de obra, el costo directo sería ' + f(CD + t.iva) +
      ' (el «subtotal» de los análisis).</p>';
    
    abrir('Resumen de costos directos', h, () => [hCostosDirectos()]);
  }

  /* rangos referenciales usuales en Bolivia, sobre el costo directo */
  const RANGOS = { gg: [10, 18], util: [5, 10], imp: [4, 5], total: [19, 33] };

  function indirectos() {
    const D = desgloseCostos(), { P, t } = D;
    const CD = D.cd(t), CI = D.ci(t);
    if (!CD) return alert('El presupuesto todavía no tiene costos.');
    /* gastos generales y utilidad se comparan por la TASA que aplica el
       proyecto (la utilidad va sobre C.D. + G.G.: 10 % aplicado son ~11 %
       del C.D.); los impuestos (IT + IVA) y el total, sobre el costo directo */
    const rango = (v, k) => {
      const [a, b] = RANGOS[k];
      const p = (k === 'gg' || k === 'util') && D.pct[k] !== undefined ? D.pct[k] : (CD ? v / CD * 100 : 0);
      const fuera = p < a - 1e-9 || p > b + 1e-9;
      return '<span class="' + (fuera ? 'fuera' : '') + '">' + a + ' – ' + b + ' %' + (fuera ? ' · fuera' : '') + '</span>';
    };
    let h = encabezado('Resumen de costos indirectos');
    h += '<h2>Costos indirectos del presupuesto</h2>';
    h += '<table><thead><tr><th style="width:30px">Nº</th><th>Componente</th><th style="width:120px">Monto (' + esc(P.moneda) +
      ')</th><th style="width:78px">% sobre C.D.</th><th style="width:90px">% del presupuesto</th>' +
      '<th style="width:110px">Rango referencial</th></tr></thead><tbody>';
    const r = (n, txt, v, k, g) => '<tr' + (g ? ' class="g"' : '') + '><td class="c">' + n + '</td><td>' + txt +
      '</td><td class="n">' + f(v) + '</td><td class="n">' + porc(v, CD) + '</td><td class="n">' + porc(v, D.total) +
      '</td><td class="c">' + (k ? rango(v, k) : '') + '</td></tr>';
    h += r('', 'Costo directo (base)', CD, null, 1);
    h += r(1, 'Gastos generales y administrativos' + pctTxt(D, 'gg'), t.gg, 'gg');
    h += r(2, 'Utilidad' + pctTxt(D, 'util'), t.util, 'util');
    h += r(3, 'Impuesto a las transacciones (IT)' + pctTxt(D, 'it'), t.it);
    h += r(4, 'IVA mano de obra' + pctTxt(D, 'iva'), t.iva);
    h += r(5, 'Total impuestos (3 + 4)', t.it + t.iva, 'imp', 1);
    h += '</tbody><tfoot><tr><td></td><td>TOTAL COSTOS INDIRECTOS (1 + 2 + 5)</td><td class="n">' + f(CI) + '</td><td class="n">' +
      porc(CI, CD) + '</td><td class="n">' + porc(CI, D.total) + '</td><td class="c">' + rango(CI, 'total') + '</td></tr></tfoot></table>';

    h += '<h2>Cierre con el presupuesto</h2><table><tbody>' +
      '<tr><td>Costo directo</td><td class="n" style="width:130px">' + f(CD) + '</td></tr>' +
      '<tr><td>Costos indirectos</td><td class="n">' + f(CI) + '</td></tr>' +
      '<tr><td>' + esc(D.etiqueta) + '</td><td class="n">' + f(D.redondeo) + '</td></tr>' +
      '<tr class="tot"><td>TOTAL PRESUPUESTO (B-1)</td><td class="n">' + f(D.total) + '</td></tr></tbody></table>';
    if (Math.abs(t.iva) >= 0.005)
      h += '<p class="nota"><b>Variante (criterio del Formulario B-2):</b> si el IVA de la mano de obra (' + f(t.iva) + ') se ' +
        'deja dentro de la mano de obra, el costo directo es ' + f(CD + t.iva) + ' y los indirectos suman ' + f(CI - t.iva) +
        ': ' + porc(CI - t.iva, CD + t.iva) + ' % sobre ese costo directo.</p>';

    h += '<h2>Costos indirectos por módulo</h2>';
    h += '<table><thead><tr><th style="width:30px">Nº</th><th>Módulo</th><th style="width:92px">Costo directo</th>' +
      '<th style="width:80px">Gastos gen.</th><th style="width:76px">Utilidad</th><th style="width:70px">IT</th>' +
      '<th style="width:70px">IVA M.O.</th><th style="width:88px">Indirectos</th><th style="width:54px">% s/C.D.</th></tr></thead><tbody>';
    D.mods.forEach((m, k) => {
      const c = D.cd(m.s), i = D.ci(m.s);
      h += '<tr><td class="c">' + (k + 1) + '</td><td>' + esc(m.n) + '</td><td class="n">' + f(c) + '</td><td class="n">' +
        f(m.s.gg) + '</td><td class="n">' + f(m.s.util) + '</td><td class="n">' + f(m.s.it) + '</td><td class="n">' + f(m.s.iva) +
        '</td><td class="n">' + f(i) + '</td><td class="n">' + porc(i, c) + '</td></tr>';
    });
    h += '</tbody><tfoot><tr><td></td><td>TOTAL</td><td class="n">' + f(CD) + '</td><td class="n">' + f(t.gg) + '</td><td class="n">' +
      f(t.util) + '</td><td class="n">' + f(t.it) + '</td><td class="n">' + f(t.iva) + '</td><td class="n">' + f(CI) +
      '</td><td class="n">' + porc(CI, CD) + '</td></tr></tfoot></table>';
    h += '<p class="nota">Costos indirectos: gastos generales, utilidad e impuestos —el impuesto a las transacciones (IT) y el ' +
      'IVA de la mano de obra—. Rangos referenciales usuales en Bolivia: gastos generales 10–18 % y utilidad 5–10 % (tasa ' +
      'aplicada); impuestos 4–5 % y total de indirectos 19–33 %, sobre el costo directo. Son orientativos: cada proyecto ' +
      'justifica los suyos.</p>';
    
    abrir('Resumen de costos indirectos', h, () => [hCostosIndirectos()]);
  }

  /* ---------------- CRONOGRAMA Y CURVA S ---------------- */
  function crono() {
    const P = MOTOR.proyecto();
    const S = MOTOR.curvaS();
    const tot = MOTOR.totalGeneral();   // el total del B-1
    let h = encabezado('CRONOGRAMA DE EJECUCIÓN Y CURVA "S"');
    h += '<h2>CRONOGRAMA DE ACTIVIDADES</h2>';
    h += '<table><thead><tr><th style="width:26px">N°</th><th style="width:34px">EDT</th><th>ACTIVIDAD</th>' +
      '<th style="width:70px">MONTO</th><th style="width:40px">DÍAS</th>' +
      '<th style="width:62px">COMIENZO</th><th style="width:62px">FIN</th>' +
      '<th style="width:56px">PREDEC.</th><th>BARRA</th></tr></thead><tbody>';
    const barra = (ini, dias) => {
      const izq = ((Number(ini) || 0) / (P.plazo || 1) * 100).toFixed(1);
      const anc = Math.max(0.6, (Number(dias) || 0) / (P.plazo || 1) * 100).toFixed(1);
      return '<td style="padding:0"><div style="position:relative;height:12px"><div style="position:absolute;left:' +
        izq + '%;width:' + anc + '%;height:10px;top:1px;background:#1a4b8c"></div></div></td>';
    };
    MOTOR.estructuraCrono().forEach(mod => {
      const fm = MOTOR.fechasDe(mod.inicio, mod.dias);
      h += '<tr style="background:#e8e5de;font-weight:bold"><td></td><td class="c">' + mod.edt + '</td><td>' +
        esc(mod.m.n) + '</td><td class="n">' + f(MOTOR.subtotalGeneral(mod.m)) + '</td><td class="c">' +
        (mod.hijas.length ? mod.dias : '—') + '</td><td class="c">' +
        (mod.hijas.length ? MOTOR.fmtFecha(fm.ini) : '—') + '</td><td class="c">' +
        (mod.hijas.length ? MOTOR.fmtFecha(fm.fin) : '—') + '</td><td></td>' +
        barra(mod.inicio, mod.dias) + '</tr>';
      mod.hijas.forEach(a => {
        const it = a.it, fa = MOTOR.fechasDe(it.inicio, it.dias);
        h += '<tr><td class="c">' + a.n + '</td><td class="c">' + a.edt + '</td><td>' + esc(it.desc) +
          '</td><td class="n">' + f(MOTOR.parcialGeneral(it)) + '</td><td class="c">' +
          Math.max(1, Number(it.dias) || 1) + '</td><td class="c">' + MOTOR.fmtFecha(fa.ini) +
          '</td><td class="c">' + MOTOR.fmtFecha(fa.fin) + '</td><td class="c">' + esc(it.pred || '') + '</td>' +
          barra(it.inicio, it.dias) + '</tr>';
      });
    });
    h += '</tbody></table>';
    h += '<p style="font-size:10px">Inicio de obra: <b>' + MOTOR.fmtFecha(MOTOR.fechaDia(0)) +
      '</b> · plazo <b>' + P.plazo + '</b> días calendario · fin <b>' +
      MOTOR.fmtFecha(MOTOR.fechasDe(0, P.plazo).fin) + '</b>. Duraciones estimadas con la mano de obra de cada análisis: jornada de ' +
      P.crono.jornada + ' h, ' + P.crono.cuadrillas + ' cuadrilla(s), ' + P.crono.diasSemana + ' días por semana.</p>';

    h += '<h2>AVANCE PROGRAMADO POR PERÍODO (MENSUAL)</h2>';
    h += '<table><thead><tr><th>PERÍODO</th>' + S.map(x => '<th>' + x.i + '</th>').join('') + '</tr></thead><tbody>' +
      '<tr><td>Monto del período</td>' + S.map(x => '<td class="n">' + f(x.monto) + '</td>').join('') + '</tr>' +
      '<tr><td>Acumulado</td>' + S.map(x => '<td class="n">' + f(x.acum) + '</td>').join('') + '</tr>' +
      '<tr><td>% acumulado</td>' + S.map(x => '<td class="n">' + x.pct.toFixed(2) + '</td>').join('') + '</tr>' +
      '</tbody></table>';
    h += '<h2>CURVA "S"</h2>' + svgCurvaS(S);
    h += '<p style="font-size:10px"><b>Monto total programado:</b> ' + f(tot) + ' ' + P.moneda + '</p>';
    abrir('Cronograma y curva S', h, () => [hCrono()]);
  }

  function svgCurvaS(S) {
    const W = 700, H = 300, mx = 46, my = 26;
    const n = S.length;
    const px = i => mx + (W - mx - 14) * (n > 1 ? i / (n - 1) : 0.5);
    const py = p => H - my - (H - my - 18) * (p / 100);
    let pts = S.map((x, i) => px(i).toFixed(1) + ',' + py(x.pct).toFixed(1)).join(' ');
    let g = '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg">';
    g += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="#fff" stroke="#bbb"/>';
    for (let p = 0; p <= 100; p += 20) {
      g += '<line x1="' + mx + '" y1="' + py(p) + '" x2="' + (W - 14) + '" y2="' + py(p) +
        '" stroke="#e2e2e2"/><text x="6" y="' + (py(p) + 4) + '" font-size="10" fill="#666">' + p + '%</text>';
    }
    S.forEach((x, i) => {
      g += '<text x="' + px(i) + '" y="' + (H - 8) + '" font-size="10" fill="#666" text-anchor="middle">' + x.i + '</text>';
      g += '<rect x="' + (px(i) - 9) + '" y="' + py(x.monto / (S[n - 1].acum || 1) * 100) + '" width="18" height="' +
        Math.max(0, H - my - py(x.monto / (S[n - 1].acum || 1) * 100)) + '" fill="#dce6f4"/>';
    });
    g += '<polyline points="' + pts + '" fill="none" stroke="#c00000" stroke-width="2.4"/>';
    S.forEach((x, i) => {
      g += '<circle cx="' + px(i) + '" cy="' + py(x.pct) + '" r="3" fill="#c00000"/>';
      g += '<text x="' + px(i) + '" y="' + (py(x.pct) - 8) + '" font-size="9" fill="#c00000" text-anchor="middle">' +
        x.pct.toFixed(1) + '</text>';
    });
    g += '<line x1="' + mx + '" y1="' + (H - my) + '" x2="' + (W - 14) + '" y2="' + (H - my) + '" stroke="#333"/>';
    g += '<line x1="' + mx + '" y1="18" x2="' + mx + '" y2="' + (H - my) + '" stroke="#333"/>';
    g += '</svg>';
    return g;
  }

  /* ---------------- EXPORTACIONES ---------------- */
  function descargar(nombre, contenido, mime) {
    const blob = new Blob([contenido], { type: mime || 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nombre;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  /* =====================================================================
     EXPORTACIÓN A EXCEL (.xlsx real, una hoja por reporte)
     ===================================================================== */
  const EST = XLSX.EST;
  const T = XLSX.T, N = XLSX.N;
  const xn = (v, s) => N(MOTOR.conv(v), s);
  const cel = (v, s, m) => ({ v, t: 's', s: s === undefined ? EST.texto : s, m: m || 1 });
  const num = (v, s, m) => ({ v: Number(v) || 0, t: 'n', s: s === undefined ? EST.num : s, m: m || 1 });

  /** Hoja nueva con la cabecera del proyecto. */
  function nuevaHoja(nombre, titulo, anchos) {
    const P = MOTOR.proyecto(), nc = anchos.length;
    const h = new XLSX.Hoja(nombre, anchos);
    h.fila([cel(titulo, EST.titulo, nc)]);
    const d = (a, b) => h.fila([cel(a, EST.etiqueta), cel(b, EST.normal, Math.max(1, nc - 1))]);
    d('Proyecto:', P.nombre);
    d('Cliente:', P.entidad || '—');
    d('Lugar:', P.ubicacion || '—');
    d('Fecha:', P.fecha);
    d('Tipo de cambio:', P.tc + '   ·   Moneda: ' + P.moneda);
    h.blanco();
    return h;
  }
  function encabezados(h, cols) {
    h.fila(cols.map(c => cel(c, EST.encab)));
    h.congelar = h.filas.length;
  }

  /* --- 1. Presupuesto general --- */
  function hPresupuesto() {
    const P = MOTOR.proyecto();
    const h = nuevaHoja('Presupuesto general', 'Presupuesto general', [6, 58, 8, 13, 15, 17]);
    encabezados(h, ['Nº', 'Descripción', 'Und.', 'Cantidad', 'Unitario', 'Parcial']);
    let n = 0;
    P.modulos.forEach(m => {
      if (P.modulos.length > 1) h.fila([cel(m.n, EST.grupo, 6)]);
      m.items.forEach(it => {
        const a = MOTOR.analisis(it); n++;
        h.fila([num(n, EST.ctr), cel(it.desc), cel(it.und, EST.ctr),
          num(it.cant, EST.num), xn(a.pu), xn(MOTOR.parcialGeneral(it))]);
      });
      if (P.modulos.length > 1)
        h.fila([cel('Subtotal ' + m.n, EST.subT, 5), xn(MOTOR.subtotalGeneral(m), EST.subN)]);
    });
    /* total y subtotales como el programa de origen: MOTOR.totalGeneral */
    h.fila([cel('Total presupuesto:', EST.totT, 5), xn(MOTOR.totalGeneral(), EST.totN)]);
    h.blanco();
    h.fila([cel('Son: ' + literal(MOTOR.conv(MOTOR.totalGeneral())) + ' ' +
      (P.moneda === 'Bs' ? 'bolivianos' : 'dólares americanos'), EST.nota, 6)]);
    return h;
  }

  /* --- 2. Presupuesto por módulo --- */
  function hModulos() {
    /* los mismos subtotales y total que el Presupuesto general */
    const P = MOTOR.proyecto(), tot = MOTOR.totalGeneral() || 1;
    const h = nuevaHoja('Presupuesto por módulo', 'Presupuesto por módulo', [6, 50, 10, 18, 14]);
    encabezados(h, ['Nº', 'Módulo', 'Ítems', 'Monto', 'Incidencia %']);
    P.modulos.forEach((m, k) => {
      const v = MOTOR.subtotalGeneral(m);
      h.fila([num(k + 1, EST.ctr), cel(m.n), num(m.items.length, EST.ctr), xn(v), num(v / tot * 100)]);
    });
    h.fila([cel('Total presupuesto:', EST.totT, 3), xn(MOTOR.totalGeneral(), EST.totN), num(100, EST.totN)]);
    return h;
  }

  /* --- 3. Análisis de precios unitarios --- */
  function hAnalisis(unItem) {
    const P = MOTOR.proyecto();
    const h = nuevaHoja('Análisis de precios', 'Análisis de precios unitarios', [6, 52, 8, 13, 15, 17]);
    let n = 0;
    P.modulos.forEach(m => m.items.forEach(it => {
      if (unItem && it !== unItem) return;
      n++;
      const a = MOTOR.analisis(it);
      h.fila([cel('Ítem ' + n + ':  ' + it.desc, EST.grupo, 6)]);
      h.fila([cel('Unidad:', EST.etiqueta), cel(it.und, EST.normal),
        cel('Cantidad:', EST.etiqueta), num(it.cant, EST.num), cel('Módulo:', EST.etiqueta), cel(m.n, EST.normal)]);
      h.fila(['Nº', 'Insumo / Parámetro', 'Und.', 'Cant.', 'Unit.', 'Parcial'].map(c => cel(c, EST.encab)));
      const blq = (tit, arr) => {
        h.fila([cel(tit, EST.subT, 6)]);
        if (!arr.length) h.fila([cel('', EST.texto), cel('(sin insumos)', EST.texto, 5)]);
        arr.forEach((x, k) => h.fila([num(k + 1, EST.ctr), cel(x.ins.d), cel(x.ins.u, EST.ctr),
          num(x.rend, EST.num4), xn(x.pu), xn(x.parcial)]));
      };
      const par = (tit, v) => h.fila([cel(tit, EST.subT, 5), xn(v, EST.subN)]);
      if (MOTOR.formatoEsOficial()) {
        blq('1. Materiales', a.grupos.M); par('Total materiales', a.mat);
        blq('2. Mano de obra', a.grupos.O); par('Subtotal mano de obra', a.mo);
        par('Cargas sociales (' + P.params.cargas + '%)', a.cargas);
        par('IVA mano de obra (' + P.params.ivaMO + '%)', a.ivaMO);
        par('Total mano de obra', a.totalMO);
        blq('3. Equipo, maquinaria y herramientas', a.grupos.E); par('Subtotal equipo y maquinaria', a.eq);
        par('Herramientas menores (' + P.params.herr + '%)', a.herr);
        par('Total equipo, maquinaria y herramientas', a.totalEQ);
        par('Subtotal (1 + 2 + 3)', a.subtotal);
        par('4. Gastos generales y administrativos (' + P.params.gg + '%)', a.gg);
        par('5. Utilidad (' + P.params.util + '%)', a.util);
        par('Parcial', a.parcial3);
        par('6. Impuestos IT (' + P.params.it + '%)', a.it);
      } else {
        blq('1. Materiales', a.grupos.M); par('Total materiales', a.mat);
        blq('2. Mano de obra', a.grupos.O); par('Subtotal mano de obra', a.mo);
        blq('3. Equipo, maquinaria y herramientas', a.grupos.E); par('Subtotal equipo y maquinaria', a.eq);
        (a.cadena || []).filter(x => x.k !== 'ent').slice(0, -1).filter(x => !x.vacia).forEach(x => {
          par(x.i + '. ' + x.n + ((x.k === 'pct' || x.k === 'imp') ? ' (' + x.pct + '%)' : ''), MOTOR.r2(x.valor));
        });
      }
      if (a.ajuste) par('Redondeo del archivo de origen', a.ajuste);
      h.fila([cel('PRECIO UNITARIO ADOPTADO (' + it.und + ')', EST.totT, 5), xn(a.pu, EST.totN)]);
      h.blanco();
    }));
    if (!n) h.fila([cel('El presupuesto no tiene ítems.', EST.nota, 6)]);
    return h;
  }

  /* Nombres de los tres subgrupos de insumos. El orden M · O · E y la
     ordenación A-Z dentro de cada uno es la misma en toda la aplicación. */
  const GRUPOS = [['M', '1. MATERIALES'], ['O', '2. MANO DE OBRA'],
  ['E', '3. EQUIPO, MAQUINARIA Y HERRAMIENTAS']];
  const NOMGRUPO = { M: 'Materiales', O: 'Mano de obra', E: 'Equipo y maquinaria' };

  /* --- 4. Precios elementales --- */
  function hElementales() {
    const L = MOTOR.insumosEnUso();          // igual que el B-3 impreso: sin los que no se usan
    const h = nuevaHoja('Precios elementales', 'Precios elementales de los insumos', [6, 54, 8, 16, 13, 20]);
    encabezados(h, ['Nº', 'Descripción', 'Und.', 'Precio', 'Fecha precio', 'Grupo']);
    GRUPOS.forEach(([t, tit]) => {
      const g = L.filter(x => x.t === t);
      if (!g.length) return;
      h.fila([cel(tit, EST.grupo, 6)]);
      g.forEach((x, k) => h.fila([num(k + 1, EST.ctr), cel(x.d), cel(x.u, EST.ctr),
        xn(x.p), cel(x.f || '—', EST.ctr), cel(NOMGRUPO[x.t])]));
      h.fila([cel('Subtotal ' + NOMGRUPO[t] + ':  ' + g.length + ' insumo(s)', EST.subT, 6)]);
    });
    if (!L.length) h.fila([cel('Ningún insumo del proyecto entra en un análisis.', EST.nota, 6)]);
    return h;
  }

  /* --- 5. Desglose de insumos general --- */
  function hInsumosGeneral() {
    const L = MOTOR.requerimiento();
    const h = nuevaHoja('Insumos general', 'Desglose de insumos — requerimiento total de la obra',
      [54, 8, 15, 14, 17, 20, 11]);
    encabezados(h, ['Descripción insumos', 'Und.', 'Cant.', 'Unit.', 'Parcial', 'Grupo', '% obra']);
    let s = 0;
    const tot = L.reduce((a, x) => a + x.monto, 0) || 1;
    GRUPOS.forEach(([t, tit]) => {
      const g = L.filter(x => x.ins.t === t);
      if (!g.length) return;
      h.fila([cel(tit, EST.grupo, 7)]);
      let st = 0;
      g.forEach(x => {
        s += x.monto; st += x.monto;
        h.fila([cel(x.ins.d), cel(x.ins.u, EST.ctr), num(x.cant, EST.num4), xn(x.p),
          xn(x.monto), cel(NOMGRUPO[x.ins.t]), num(x.monto / tot * 100)]);
      });
      h.fila([cel('Subtotal ' + NOMGRUPO[t], EST.subT, 4), xn(st, EST.subN),
        cel('', EST.subT), num(st / tot * 100, EST.subN)]);
    });
    h.fila([cel('Total:', EST.totT, 4), xn(s, EST.totN), cel('', EST.totT), num(100, EST.totN)]);
    return h;
  }

  /* --- 6. Desglose de insumos por ítem ---
     Cada ítem lleva sus insumos separados en tres subgrupos resaltados
     (materiales, mano de obra, equipo), cada uno con su subtotal. */
  function hInsumosPorItem() {
    const P = MOTOR.proyecto();
    const h = nuevaHoja('Insumos por ítem', 'Desglose de insumos por ítem', [54, 8, 14, 15, 17]);
    encabezados(h, ['Ítems / Insumos', 'Und.', 'Unit.', 'Cant.', 'Parcial']);
    let g = 0, n = 0;
    P.modulos.forEach(m => m.items.forEach(it => {
      n++;
      const a = MOTOR.analisis(it), q = Number(it.cant) || 0;
      h.fila([cel(n + '. ' + it.desc + '   (' + it.und + ' × ' + it.cant + ')', EST.grupo, 5)]);
      let s = 0;
      GRUPOS.forEach(([t, tit]) => {
        const arr = a.grupos[t];
        h.fila([cel(tit, EST.subT, 5)]);
        if (!arr.length) { h.fila([cel('(sin insumos)', EST.nota, 5)]); return; }
        let st = 0;
        arr.forEach(x => {
          /* el parcial sale del renglón del B-2 (`bruto`, con la precisión
             del archivo si la tiene), así el costo directo del ítem es el
             mismo que en su análisis */
          const c = x.rend * q, parcial = MOTOR.r2(x.bruto * q);
          s += parcial; st += parcial;
          h.fila([cel(x.ins.d), cel(x.ins.u, EST.ctr), xn(x.pu), num(c, EST.num4), xn(parcial)]);
        });
        h.fila([cel('Subtotal ' + NOMGRUPO[t], EST.subT, 4), xn(st, EST.subN)]);
      });
      g += s;
      h.fila([cel('Costo directo del ítem', EST.totT, 4), xn(s, EST.totN)]);
      h.blanco();
    }));
    h.fila([cel('Total:', EST.totT, 4), xn(g, EST.totN)]);
    return h;
  }

  /* --- 7. Resumen general (parámetros) --- */
  function hResumenGeneral() {
    /* Fila por fila de la cadena, sea la oficial o una propia: cada ítem
       aporta el valor de esa fila por su cantidad (MOTOR.resumenParametros).
       Dos columnas de monto: la exacta y la del B-2 impreso (cada fila a 2
       decimales por unidad × cantidad, como la arma PRESCOM). Ninguna suma el
       total —el total sale del P.U. ya redondeado—, así que la diferencia va
       como fila propia y el resumen cierra con el B-1. Los subtotales se
       muestran para leerlo igual que el B-2, pero no entran en la suma. */
    /* Con la forma que pidió Alvaro (22/10/2026, sobre el Excel del CRECER):
       cinco columnas y las tres filas de cierre. La columna «como PRESCOM»
       sigue disponible en MOTOR.resumenParametros('impreso'). */
    const { ex, filas } = filasParametros();
    const h = nuevaHoja('Resumen general', 'Resumen general por parámetro', [6, 44, 26, 18, 10]);
    encabezados(h, ['Nº', 'Parámetro', 'Fórmula', 'Monto', 'Inc. %']);
    filas.forEach(x => h.fila([num(x.i, EST.ctr), cel(x.n, x.sub ? EST.subT : undefined), cel(x.formula),
      xn(x.monto, x.sub ? EST.subN : undefined), num(x.inc)]));
    h.fila([cel('', EST.subT), cel('Suma de los parámetros (sin subtotales)', EST.subT), cel('', EST.subT),
      xn(ex.suma, EST.subN), num(ex.total ? ex.suma / ex.total * 100 : 0, EST.subN)]);
    h.fila([cel(''), cel('Diferencia por redondeo del precio unitario'),
      cel('Σ P.U. redondeado × cant. − suma de parámetros'),
      xn(ex.redondeo), num(ex.total ? ex.redondeo / ex.total * 100 : 0)]);
    h.fila([cel('', EST.totT), cel('Total presupuesto:', EST.totT), cel('', EST.totT),
      xn(ex.total, EST.totN), num(100, EST.totN)]);
    return h;
  }

  /* --- 7b. Costos directos e indirectos (los mismos números del reporte) --- */
  function hCostosDirectos() {
    const D = desgloseCostos(), t = D.t, CD = D.cd(t) || 1;
    const h = nuevaHoja('Costos directos', 'Resumen de costos directos', [6, 46, 18, 12, 14]);
    encabezados(h, ['Nº', 'Componente', 'Monto', '% del C.D.', '% del presup.']);
    const r = (n, txt, v, s) => h.fila([n === '' ? cel('') : num(n, EST.ctr), cel(txt, s ? EST.subT : undefined),
      xn(v, s ? EST.subN : undefined), num(v / CD * 100), num(D.total ? v / D.total * 100 : 0)]);
    r(1, 'Materiales', t.mat); r(2, 'Mano de obra', t.mo); r(3, 'Cargas sociales' + pctTxt(D, 'cargas'), t.cargas);
    r(4, 'Total mano de obra', t.mo + t.cargas, 1);
    r(5, 'Equipo y maquinaria', t.eq); r(6, 'Herramientas menores' + pctTxt(D, 'herr'), t.herr);
    r(7, 'Total equipo, maquinaria y herramientas', t.eq + t.herr, 1);
    if (Math.abs(t.otroD) >= 0.005) r(8, 'Otros costos directos', t.otroD);
    h.fila([cel('', EST.totT), cel('COSTO DIRECTO TOTAL', EST.totT), xn(D.cd(t), EST.totN), num(100, EST.totN),
      num(D.total ? D.cd(t) / D.total * 100 : 0, EST.totN)]);
    h.blanco();
    h.fila([cel('Por módulo', EST.grupo, 5)]);
    h.fila(['', 'Módulo', 'Costo directo', '% del C.D.', ''].map(c => cel(c, EST.encab)));
    D.mods.forEach((m, k) => h.fila([num(k + 1, EST.ctr), cel(m.n), xn(D.cd(m.s)), num(D.cd(m.s) / CD * 100), cel('')]));
    return h;
  }
  function hCostosIndirectos() {
    const D = desgloseCostos(), t = D.t, CD = D.cd(t) || 1, CI = D.ci(t);
    const h = nuevaHoja('Costos indirectos', 'Resumen de costos indirectos', [6, 46, 18, 12, 14]);
    encabezados(h, ['Nº', 'Componente', 'Monto', '% s/C.D.', '% del presup.']);
    const r = (n, txt, v, s) => h.fila([n === '' ? cel('') : num(n, EST.ctr), cel(txt, s ? EST.subT : undefined),
      xn(v, s ? EST.subN : undefined), num(v / CD * 100), num(D.total ? v / D.total * 100 : 0)]);
    r('', 'Costo directo (base)', D.cd(t), 1);
    r(1, 'Gastos generales y administrativos' + pctTxt(D, 'gg'), t.gg);
    r(2, 'Utilidad' + pctTxt(D, 'util'), t.util);
    r(3, 'Impuesto a las transacciones (IT)' + pctTxt(D, 'it'), t.it);
    r(4, 'IVA mano de obra' + pctTxt(D, 'iva'), t.iva);
    r(5, 'Total impuestos', t.it + t.iva, 1);
    h.fila([cel('', EST.totT), cel('TOTAL COSTOS INDIRECTOS', EST.totT), xn(CI, EST.totN), num(CI / CD * 100, EST.totN),
      num(D.total ? CI / D.total * 100 : 0, EST.totN)]);
    r('', D.etiqueta, D.redondeo);
    r('', 'Total presupuesto (B-1)', D.total, 1);
    h.blanco();
    h.fila([cel('Por módulo', EST.grupo, 5)]);
    h.fila(['', 'Módulo', 'Indirectos', '% s/C.D.', ''].map(c => cel(c, EST.encab)));
    D.mods.forEach((m, k) => { const c = D.cd(m.s) || 1, i = D.ci(m.s);
      h.fila([num(k + 1, EST.ctr), cel(m.n), xn(i), num(i / c * 100), cel('')]); });
    return h;
  }

  /* --- 8. Resumen por incidencia --- */
  function hIncidencia() {
    /* los parciales y el total del B-1 (MOTOR.totalGeneral): el mismo número
       que el presupuesto impreso, también en un proyecto importado */
    const P = MOTOR.proyecto(), tot = MOTOR.totalGeneral() || 1;
    const L = [];
    P.modulos.forEach(m => m.items.forEach(it => L.push({ m, it, v: MOTOR.parcialGeneral(it) })));
    L.sort((a, b) => b.v - a.v);
    const h = nuevaHoja('Resumen por incidencia', 'Resumen por incidencia económica', [6, 52, 28, 17, 13, 14]);
    encabezados(h, ['Nº', 'Descripción ítem', 'Módulo', 'Parcial', 'Incidencia %', 'Acumulado %']);
    let ac = 0;
    L.forEach((x, k) => {
      ac += x.v / tot * 100;
      h.fila([num(k + 1, EST.ctr), cel(x.it.desc), cel(x.m.n), xn(x.v),
        num(x.v / tot * 100), num(ac)]);
    });
    h.fila([cel('Totales:', EST.totT, 3), xn(tot, EST.totN), num(100, EST.totN), cel('', EST.totT)]);
    return h;
  }

  /* --- 9. Cómputos métricos --- */
  function hComputos() {
    const P = MOTOR.proyecto();
    const h = nuevaHoja('Cómputos métricos', 'Planilla de cómputos métricos', [46, 10, 12, 12, 14, 12, 14, 15]);
    encabezados(h, ['Descripción / parte', 'Veces', 'Largo (m)', 'Ancho (m)', 'Alto / esp. (m)',
      'Área (m²)', 'Volumen (m³)', 'Parcial']);
    let n = 0, hay = false;
    P.modulos.forEach(m => m.items.forEach(it => {
      n++;
      if (!it.computos || !it.computos.length) return;
      hay = true;
      h.fila([cel(n + '. ' + it.desc + '   (' + it.und + ')', EST.grupo, 8)]);
      /* las medidas que el usuario dejó vacías van vacías, no en cero */
      const md = v => Number(v) ? num(v) : cel('', EST.num);
      it.computos.forEach(c => h.fila([cel(c.d), num(c.n || 0), md(c.l), md(c.a), md(c.h),
        md(c.ar), md(c.vo), num(MOTOR.parcialComputo(c), EST.num4)]));
      h.fila([cel('Total ' + it.und, EST.subT, 7), num(MOTOR.totalComputos(it), EST.subN)]);
    }));
    if (!hay) h.fila([cel('No se cargaron cómputos métricos en este proyecto.', EST.nota, 8)]);
    return h;
  }

  /* --- 10. Cronograma y curva S --- */
  function hCrono() {
    const P = MOTOR.proyecto();
    const base = P.inicioObra ? new Date(P.inicioObra + 'T00:00:00') : new Date();
    const dia = d => { const x = new Date(base); x.setDate(x.getDate() + (Number(d) || 0)); return x.toLocaleDateString('es-BO'); };
    const h = nuevaHoja('Cronograma', 'Cronograma general de ejecución', [6, 52, 17, 14, 14, 9]);
    encabezados(h, ['Nº', 'Actividad', 'Monto', 'Inicia', 'Finaliza', 'Días']);
    let n = 0;
    P.modulos.forEach(m => m.items.forEach(it => {
      n++;
      /* el último día INCLUIDO, igual que el cronograma en pantalla y en el
         HTML (MOTOR.fechasDe); antes acá salía un día más tarde */
      const dur = Math.max(1, Number(it.dias) || 1);
      h.fila([num(n, EST.ctr), cel(it.desc), xn(MOTOR.parcialGeneral(it)),
        cel(dia(it.inicio), EST.ctr), cel(dia((Number(it.inicio) || 0) + dur - 1), EST.ctr),
        num(dur, EST.ctr)]);
    }));
    h.fila([cel('Plazo total:', EST.totT, 2), xn(MOTOR.totalGeneral(), EST.totN),
      cel(P.plazo + ' días calendario', EST.totT, 2), cel('', EST.totT)]);
    h.blanco();
    const S = MOTOR.curvaS();
    /* el rótulo ocupa las dos primeras columnas (la primera sola lo cortaba) y
       cada mes tiene ancho para su monto: si no, Excel muestra ##### */
    h.sinTitulos = true;      // al imprimir, los títulos del cronograma no van sobre la curva S
    h.anchos[5] = 14;
    while (h.anchos.length < S.length + 2) h.anchos.push(14);
    h.fila([cel('Curva "S" — avance programado', EST.grupo, Math.max(6, S.length + 2))]);
    h.fila([cel('Período (mes)', EST.encab, 2)].concat(S.map(x => cel(x.i, EST.encab))));
    h.fila([cel('Monto del período', EST.etiqueta, 2)].concat(S.map(x => xn(x.monto))));
    h.fila([cel('Acumulado', EST.etiqueta, 2)].concat(S.map(x => xn(x.acum))));
    h.fila([cel('% acumulado', EST.etiqueta, 2)].concat(S.map(x => num(x.pct))));
    return h;
  }

  /* =====================================================================
     COMPARACIÓN CONTRA OTRO .boq — libro aparte, dos hojas

     No entra en el libro de reportes: se arma a pedido desde HERRAMIENTAS →
     Comparar con otro proyecto, porque necesita el segundo archivo. Las dos
     hojas contestan las dos preguntas que uno se hace al revisar una versión
     contra otra: qué ítem se movió, y qué insumo lo movió.
     ===================================================================== */

  const NOM_ESTADO = {
    igual: 'sin cambio', subio: 'incremento', bajo: 'decremento',
    soloA: 'solo en este proyecto', soloB: 'solo en el archivo'
  };
  const raya = () => cel('—', EST.ctr);
  /** Porcentaje; sin base de comparación va una raya, no un cero. */
  const pc = v => (v === null || v === undefined) ? raya() : num(v);

  /** Cabecera de una hoja de comparación: los dos archivos, uno sobre otro. */
  function hojaComparar(nombre, titulo, anchos, A, B, archivo) {
    const nc = anchos.length;
    const h = new XLSX.Hoja(nombre, anchos);
    h.fila([cel(titulo, EST.titulo, nc)]);
    const d = (a, b) => h.fila([cel(a, EST.etiqueta), cel(b, EST.normal, Math.max(1, nc - 1))]);
    d('Este proyecto:', A.nombre || '—');
    d('El archivo:', (B.nombre || '—') + (archivo ? '   ·   ' + archivo : ''));
    d('Entidad:', (A.entidad || '—') + '   contra   ' + (B.entidad || '—'));
    d('Fecha:', (A.fecha || '—') + '   contra   ' + (B.fecha || '—'));
    d('Moneda:', 'Bs — los montos van en bolivianos, que es como se guardan los precios');
    h.blanco();
    return h;
  }

  /* --- comparación 1. el presupuesto, ítem contra ítem --- */
  function hComparaItems(C, A, B, archivo) {
    const h = hojaComparar('Presupuesto comparado',
      'Comparación del presupuesto — ítem contra ítem',
      [5, 26, 46, 7, 12, 13, 15, 12, 13, 15, 14, 10, 21], A, B, archivo);
    encabezados(h, ['Nº', 'Módulo', 'Ítem', 'Und.',
      'Cant. (este)', 'P.U. (este)', 'Total (este)',
      'Cant. (archivo)', 'P.U. (archivo)', 'Total (archivo)',
      'Dif. total (Bs)', 'Dif. %', 'Estado']);
    C.items.forEach(function (x, k) {
      const a = x.a, b = x.b, u = a || b;
      h.fila([
        num(k + 1, EST.ctr),
        cel(u.modulo),
        cel(u.desc + (x.undCambia ? '   [la unidad cambió: ' + a.und + ' → ' + b.und + ']' : '')),
        cel(u.und, EST.ctr),
        a ? num(a.cant) : raya(), a ? xn(a.pu) : raya(), a ? xn(a.total) : raya(),
        b ? num(b.cant) : raya(), b ? xn(b.pu) : raya(), b ? xn(b.total) : raya(),
        (a && b) ? num(x.dTot.d) : raya(),
        (a && b) ? pc(x.dTot.pct) : raya(),
        cel(NOM_ESTADO[x.estado], EST.ctr)
      ]);
    });
    if (!C.items.length) h.fila([cel('Ninguno de los dos proyectos tiene ítems.', EST.nota, 13)]);
    /* La fila de totales respeta las columnas: cada monto cae bajo su propio
       encabezado. Las cuentas de ítems van en el rótulo, no en la columna de
       cantidades, que está en unidades de obra y no se puede sumar. */
    const t = C.totales, dT = MOTOR.r2(t.totalB - t.totalA);
    h.fila([cel('TOTALES  —  este proyecto: ' + t.itemsA + ' ítem(s)   ·   el archivo: ' +
      t.itemsB + ' ítem(s)', EST.totT, 4),
      cel('', EST.totT), cel('', EST.totT), xn(t.totalA, EST.totN),
      cel('', EST.totT), cel('', EST.totT), xn(t.totalB, EST.totN),
      num(dT, EST.totN),
      t.totalA ? num(MOTOR.r2(dT / t.totalA * 100), EST.totN) : cel('', EST.totT),
      cel('', EST.totT)]);
    h.blanco();
    h.fila([cel('Los ítems se emparejan por su descripción. Los que están en un solo archivo van ' +
      'al final y sin diferencia: no hay contra qué compararlos.', EST.nota, 13)]);
    return h;
  }

  /* --- comparación 2. los insumos, insumo contra insumo --- */
  function hComparaInsumos(C, A, B, archivo) {
    const h = hojaComparar('Insumos comparados',
      'Comparación de insumos — precio, cantidad de obra y monto',
      [5, 15, 46, 7, 13, 14, 15, 13, 14, 15, 13, 10, 14, 21], A, B, archivo);
    encabezados(h, ['Nº', 'Grupo', 'Insumo', 'Und.',
      'Precio (este)', 'Cant. (este)', 'Monto (este)',
      'Precio (archivo)', 'Cant. (archivo)', 'Monto (archivo)',
      'Dif. precio', 'Dif. %', 'Dif. monto', 'Estado']);
    const NOMG = { M: 'Material', O: 'Mano de obra', E: 'Equipo' };
    C.insumos.forEach(function (x, k) {
      const a = x.a, b = x.b, u = a || b;
      h.fila([
        num(k + 1, EST.ctr),
        cel(NOMG[u.t] || u.t, EST.ctr),
        cel(u.d + (x.undCambia ? '   [la unidad cambió: ' + a.u + ' → ' + b.u + ']' : '')),
        cel(u.u, EST.ctr),
        a ? xn(a.p) : raya(), a ? num(a.cant, EST.num4) : raya(), a ? xn(a.monto) : raya(),
        b ? xn(b.p) : raya(), b ? num(b.cant, EST.num4) : raya(), b ? xn(b.monto) : raya(),
        (a && b) ? num(x.dP.d) : raya(),
        (a && b) ? pc(x.dP.pct) : raya(),
        (a && b) ? num(x.dMonto.d) : raya(),
        cel(NOM_ESTADO[x.estado], EST.ctr)
      ]);
    });
    if (!C.insumos.length)
      h.fila([cel('En ninguno de los dos proyectos hay insumos dentro de un análisis.', EST.nota, 14)]);
    const t = C.totales, dM = MOTOR.r2(t.montoB - t.montoA);
    h.fila([cel('TOTALES  —  este proyecto: ' + t.insumosA + ' insumo(s)   ·   el archivo: ' +
      t.insumosB + ' insumo(s)', EST.totT, 4),
      cel('', EST.totT), cel('', EST.totT), xn(t.montoA, EST.totN),
      cel('', EST.totT), cel('', EST.totT), xn(t.montoB, EST.totN),
      cel('', EST.totT), cel('', EST.totT), num(dM, EST.totN),
      cel('', EST.totT)]);
    h.blanco();
    h.fila([cel('«Incremento» y «decremento» miran el PRECIO del insumo. La columna «Dif. monto» ' +
      'es lo que ese cambio le cuesta o le ahorra a la obra: cruza el precio con la cantidad que ' +
      'consume el presupuesto, así que también se mueve si cambió un rendimiento o la cantidad ' +
      'de un ítem.', EST.nota, 14)]);
    h.fila([cel('Solo se listan los insumos que entran en algún análisis: los cargados sin uso no ' +
      'aportan ni cantidad ni monto.', EST.nota, 14)]);
    return h;
  }

  /**
   * Libro .xlsx con la comparación contra otro proyecto: una hoja con el
   * presupuesto ítem contra ítem y otra con los insumos, insumo contra insumo.
   * @param {Object} otro proyecto leído del .boq, SIN abrirlo ni reemplazar nada
   * @param {string} [archivo] nombre del archivo, para el encabezado
   * @returns {Object} la comparación, por si el llamador quiere mostrarla
   */
  function excelComparacion(otro, archivo) {
    const A = MOTOR.proyecto();
    const C = MOTOR.compararProyectos(A, otro);
    const datos = XLSX.libro([hComparaItems(C, A, otro, archivo),
                              hComparaInsumos(C, A, otro, archivo)]);
    descargar(nombreArchivo(A.nombre) + '_comparacion.xlsx', datos,
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    return C;
  }

  const HOJAS = [
    ['Presupuesto general', hPresupuesto],
    ['Presupuesto por módulo', hModulos],
    ['Análisis de precios', hAnalisis],
    ['Precios elementales', hElementales],
    ['Insumos general', hInsumosGeneral],
    ['Insumos por ítem', hInsumosPorItem],
    ['Resumen general', hResumenGeneral],
    ['Costos directos', hCostosDirectos],
    ['Costos indirectos', hCostosIndirectos],
    ['Resumen por incidencia', hIncidencia],
    ['Cómputos métricos', hComputos],
    ['Cronograma', hCrono]
  ];

  /**
   * Genera un libro .xlsx real con una hoja por reporte.
   * @param {string[]} [cuales] nombres de hoja a incluir (por defecto, todas)
   */
  function excelLibro(cuales) {
    const P = MOTOR.proyecto();
    const sel = HOJAS.filter(h => !cuales || !cuales.length || cuales.indexOf(h[0]) >= 0);
    if (!sel.length) { alert('Seleccione al menos un reporte.'); return; }
    const datos = XLSX.libro(sel.map(h => h[1]()));
    descargar(nombreArchivo(P.nombre) + '.xlsx', datos,
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    return datos;
  }

  /**
   * El Excel de UN reporte, vestido como la ventana que lo muestra: encabezado
   * y pie propios, firmas, color y hoja de la plantilla. Trabaja sobre copias,
   * así se puede bajar varias veces cambiando el diseño.
   */
  function excelVestido(armadas) {
    const D = diseno(), centrado = D.estilo === 'institucional';
    const hojas = armadas.map(o => {
      const h = new XLSX.Hoja(o.n, o.anchos), nc = o.anchos.length;
      const arriba = membrete() ? membrete().split(SALTO).map((l, i) => [cel(l, centrado ? (i ? EST.ctrN : EST.ctrB)
        : (i ? EST.normal : EST.etiqueta), nc)]).concat([[]]) : [];
      /* con la primera columna angosta (la del Nº) «Proyecto:» salía cortado:
         rótulo y dato van juntos en una celda a todo el ancho */
      h.filas = arriba.concat(o.filas.map((f, i) => i < 7 && o.anchos[0] < 16 && f.length === 2 &&
        f[0].s === EST.etiqueta && f[1].s === EST.normal ? [cel(f[0].v + ' ' + f[1].v, EST.normal, nc)] : f));
      h.congelar = o.congelar ? o.congelar + arriba.length : 0;
      h.sinTitulos = o.sinTitulos;
      h.pagina = { papel: HOJAS_PAPEL[D.hoja].papel, orient: D.orient };
      if (D.firmas.length) {
        h.blanco().blanco().blanco().blanco();
        const F = D.firmas.map(partesFirma).filter(x => x.length), tr = repartir(o.anchos, F.length);
        [0, 1].forEach(k => {
          if (!F.some(x => x[k])) return;
          const fila = [];
          F.forEach((x, i) => {
            if (i) fila.push(null);                   // una columna de aire entre firmas
            fila.push(cel(x[k] || '', k ? EST.ctrN : EST.firma, tr[i]));
          });
          h.fila(fila);
        });
      }
      if (pie()) { h.blanco(); pie().split(SALTO).forEach(l => h.fila([cel(l, EST.nota, nc)])); }
      return h;
    });
    const c = D.color.slice(1).toUpperCase();
    return XLSX.libro(hojas, D.color === '#000000'
      ? { titulo: '000000', fondo: 'E6E6E6', letra: '000000', grupo: 'D0D0D0' }
      : { titulo: c, fondo: c, letra: letraSobre(D.color).slice(1).toUpperCase(), grupo: c });
  }
  /** Cuántas columnas ocupa cada firma, parecidas en ancho, con una libre
      entre una y otra. Nunca menos de una columna por firma. */
  function repartir(anchos, k) {
    const out = [], total = anchos.reduce((a, b) => a + b, 0);
    let i = 0;
    for (let f = 0; f < k; f++) {
      const quedan = k - f - 1, tope = Math.max(i + 1, anchos.length - quedan * 2);
      let ancho = 0, n = 0;
      while (i < tope && (n === 0 || f === k - 1 || ancho < total / k * 0.8)) { ancho += anchos[i] || 0; i++; n++; }
      out.push(n); i++;
    }
    return out;
  }

  const excelPresupuesto = () => excelLibro();
  const nombresHojas = () => HOJAS.map(h => h[0]);

  function csvInsumos() {
    const L = MOTOR.requerimiento();
    let c = 'TIPO;DESCRIPCION;UNIDAD;CANTIDAD;PRECIO UNITARIO;FECHA PRECIO;MONTO\n';
    const nom = { M: 'MATERIAL', O: 'MANO DE OBRA', E: 'EQUIPO' };
    L.forEach(x => {
      c += [nom[x.ins.t], '"' + x.ins.d.replace(/"/g, "'") + '"', x.ins.u,
      x.cant, x.p, x.ins.f || '', x.monto].join(';') + '\n';
    });
    descargar(nombreArchivo(MOTOR.proyecto().nombre) + '_insumos.csv', '﻿' + c, 'text/csv;charset=utf-8');
  }

  const nombreArchivo = s => (s || 'proyecto').replace(/[^\wáéíóúñÁÉÍÓÚÑ -]/g, '').trim().replace(/\s+/g, '_');

  /* ---------------- número a literal ---------------- */
  const UNI = ['', 'UN', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE', 'OCHO', 'NUEVE', 'DIEZ',
    'ONCE', 'DOCE', 'TRECE', 'CATORCE', 'QUINCE', 'DIECISÉIS', 'DIECISIETE', 'DIECIOCHO', 'DIECINUEVE',
    'VEINTE', 'VEINTIUNO', 'VEINTIDÓS', 'VEINTITRÉS', 'VEINTICUATRO', 'VEINTICINCO', 'VEINTISÉIS',
    'VEINTISIETE', 'VEINTIOCHO', 'VEINTINUEVE'];
  const DEC = ['', '', '', 'TREINTA', 'CUARENTA', 'CINCUENTA', 'SESENTA', 'SETENTA', 'OCHENTA', 'NOVENTA'];
  const CEN = ['', 'CIENTO', 'DOSCIENTOS', 'TRESCIENTOS', 'CUATROCIENTOS', 'QUINIENTOS', 'SEISCIENTOS',
    'SETECIENTOS', 'OCHOCIENTOS', 'NOVECIENTOS'];

  function tres(n) {
    if (n === 0) return '';
    if (n === 100) return 'CIEN';
    let s = '';
    const c = Math.floor(n / 100), resto = n % 100;
    if (c) s += CEN[c] + ' ';
    if (resto < 30) s += UNI[resto];
    else {
      const d = Math.floor(resto / 10), u = resto % 10;
      s += DEC[d] + (u ? ' Y ' + UNI[u] : '');
    }
    return s.trim();
  }
  function literal(v) {
    v = Math.abs(Number(v) || 0);
    const ent = Math.floor(v);
    const cent = Math.round((v - ent) * 100);
    if (ent === 0) return 'CERO ' + String(cent).padStart(2, '0') + '/100';
    let s = '';
    const mill = Math.floor(ent / 1e6), mil = Math.floor((ent % 1e6) / 1000), un = ent % 1000;
    if (mill) s += (mill === 1 ? 'UN MILLÓN' : tres(mill) + ' MILLONES') + ' ';
    if (mil) s += (mil === 1 ? 'MIL' : tres(mil) + ' MIL') + ' ';
    if (un) s += tres(un);
    return s.trim() + ' ' + String(cent).padStart(2, '0') + '/100';
  }

  return {
    b1, b2, b3, insumos, computos, resumen, crono, parametros, directos, indirectos,
    excelPresupuesto, excelLibro, nombresHojas, excelComparacion,
    csvInsumos, descargar, literal, esc, abrir, membrete, MEMBRETE_DEF,
    pie, diseno, usarPlantilla, misPlantillas, registrarCambio, sincronizar, alPedirCuenta, excelVestido
  };
})();
