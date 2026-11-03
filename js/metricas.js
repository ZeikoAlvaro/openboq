/* =========================================================================
   OpenBOQ — métricas de uso (Umami)
   -------------------------------------------------------------------------
   Para qué: el panel de administración ve solo a quien entra con su cuenta
   (versión, perfil, resumen del Drive). Quien usa OpenBOQ sin iniciar
   sesión no deja rastro en ningún lado, y es la mayoría. Umami cuenta
   visitas y acciones de TODOS, y cada evento lleva la marca `cuenta`
   (si / no) para separar a los invitados de los que entraron.

   Qué se manda: la página, el país (Umami lo saca de la IP y la
   descarta), el navegador y el nombre de la acción. NUNCA el contenido del
   proyecto, nombres, montos, correos ni el identificador de la cuenta.
   Umami no usa cookies ni guarda nada en el navegador.

   Qué se mide:
     - la visita (pageview automático al cargar);
     - cada pestaña que se abre, como página virtual /vista/<nombre>: así
       sale en «Páginas» sin configuraciones complejas;
     - las acciones de la lista ACCIONES, como evento con nombre propio.
       Se registra el CLIC (la intención), no si la acción terminó bien.

   Marcas en todos los eventos (propiedades personalizadas):
     cuenta    si | no       sesión iniciada al cargar la página
     interfaz  simple | completa | sin elegir
   Entrar o salir de la cuenta recarga la página, así que la marca no
   queda vieja.

   Dónde NO corre: aplicación de escritorio (Electron/Tauri), localhost,
   127.0.0.1 y file://. Ahí no se carga ni el script: las pruebas y el
   servidor local no ensucian los números.

   Para activarlo: sitio `openboq.pages.dev` en Umami Cloud (cloud.umami.is).
   Mientras SCRIPT o WEBSITE_ID estén vacíos no se carga nada.
   ========================================================================= */
'use strict';

const METRICAS = (() => {

  const SCRIPT = 'https://cloud.umami.is/script.js';
  const WEBSITE_ID = 'bc0b7702-7c2c-4766-a3e3-3f22f3853979';

  /* identificador de data-acc → nombre del evento en Umami.
     Varias acciones pueden caer en el mismo evento. */
  const ACCIONES = {
    nuevo: 'Proyecto nuevo',
    abrir: 'Abrir .boq',
    guardar: 'Guardar .boq',
    guardarComo: 'Guardar .boq',
    importarDDP: 'Importar PRESCOM',
    importarSueltos: 'Importar PRESCOM',
    exportarDdp: 'Exportar PRESCOM',
    exportarXls: 'Exportar Excel',
    exportarXlsSel: 'Exportar Excel',
    exportarCsvIns: 'Exportar Excel',
    repPresupuesto: 'Reporte',
    repAnalisis: 'Reporte',
    repElementales: 'Reporte',
    repInsumos: 'Reporte',
    repComputos: 'Reporte',
    repCrono: 'Reporte',
    repResumen: 'Reporte',
    cuenta: 'Mi cuenta',
    driveConectar: 'Conectar Drive',
    driveGuardarProyecto: 'Guardar en Drive',
    nuevaBasePropia: 'Base propia nueva',
    cambiarModo: 'Cambiar interfaz'
  };

  function apagado() {
    if (!SCRIPT || !WEBSITE_ID) return true;
    if (window.OPENBOQ_ESCRITORIO || window.__TAURI__ || window.__TAURI_INTERNALS__) return true;
    if (location.protocol === 'file:') return true;
    const h = location.hostname;
    return h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || h === '';
  }

  function conCuenta() {
    try { return typeof NUBE !== 'undefined' && NUBE.hayToken && NUBE.hayToken(); }
    catch (e) { return false; }
  }

  /* El mismo perfil que guarda el modo simple (ui.js, CLAVE_PERFIL). */
  function interfaz() {
    try {
      const p = JSON.parse(localStorage.getItem('openboq_perfil') || 'null');
      return p && p.modo ? (p.modo === 'simple' ? 'simple' : 'completa') : 'sin elegir';
    } catch (e) { return 'sin elegir'; }
  }

  function marcas() {
    return { cuenta: conCuenta() ? 'si' : 'no', interfaz: interfaz() };
  }

  const activo = !apagado();

  if (activo) {
    const s = document.createElement('script');
    s.defer = true;
    s.src = SCRIPT;
    s.setAttribute('data-website-id', WEBSITE_ID);
    s.onload = () => {
      try {
        if (window.umami && typeof window.umami.track === 'function' && Array.isArray(window.__umamiQueue)) {
          const cola = window.__umamiQueue.slice();
          window.__umamiQueue = [];
          cola.forEach(item => {
            if (item.tipo === 'evento') {
              window.umami.track(item.nombre, item.props);
            } else if (item.tipo === 'vista') {
              window.umami.track(props => ({ ...props, url: location.origin + '/vista/' + item.v, title: item.v }));
            }
          });
        }
      } catch (e) { }
    };
    s.onerror = () => { /* bloqueador de anuncios o sin red: la aplicación sigue igual */ };
    document.head.appendChild(s);
  }

  function evento(nombre) {
    if (!activo || !nombre) return;
    try {
      const p = marcas();
      if (window.umami && typeof window.umami.track === 'function') {
        window.umami.track(nombre, p);
      } else {
        window.__umamiQueue = window.__umamiQueue || [];
        window.__umamiQueue.push({ tipo: 'evento', nombre, props: p });
      }
    } catch (e) { /* las métricas nunca rompen la aplicación */ }
  }

  return {
    activo: () => activo,
    /* Llamado desde el despachador de data-acc de ui.js. Lo que no está en
       la lista no se manda. */
    accion(acc) { evento(ACCIONES[acc]); },
    /* Cada pestaña como página virtual. */
    vista(v) {
      if (!activo || !v) return;
      try {
        if (window.umami && typeof window.umami.track === 'function') {
          window.umami.track(props => ({ ...props, url: location.origin + '/vista/' + v, title: v }));
        } else {
          window.__umamiQueue = window.__umamiQueue || [];
          window.__umamiQueue.push({ tipo: 'vista', v });
        }
      } catch (e) { }
    }
  };
})();
