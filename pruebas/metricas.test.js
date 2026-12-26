/* Métricas con Umami (js/metricas.js).

   Lo que no se negocia:
   - sin SCRIPT o WEBSITE_ID, en localhost o en el escritorio no se carga nada ni se
     llama a nadie: las pruebas y el servidor local no ensucian los números;
   - cada evento lleva la marca `cuenta` (si / no) e `interfaz`;
   - solo salen las acciones de la lista, nunca un identificador cualquiera;
   - y que index.html y la CSP dejen pasar a cloud.umami.is.                  */
const vm = require('vm');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..');
const errores = [];
const ok = (c, m) => console.log((c ? '  ✓ ' : '  ✗ ') + m) || (c ? 0 : errores.push(m));

const fuente = fs.readFileSync(path.join(dir, 'js/metricas.js'), 'utf8');

function armar({ host = 'openboq.pages.dev', script = 'https://cloud.umami.is/script.js',
  websiteId = 'bc0b7702-7c2c-4766-a3e3-3f22f3853979',
  token = false, perfil = null, escritorio = false } = {}) {
  const agregados = [];
  const ls = new Map();
  if (perfil) ls.set('openboq_perfil', JSON.stringify(perfil));
  const win = {
    location: { hostname: host, protocol: 'https:', origin: 'https://' + host },
    document: {
      createElement: () => {
        const el = {
          setAttribute(k, v) { el[k] = v; }
        };
        return el;
      },
      head: { appendChild: s => agregados.push(s) }
    },
    localStorage: { getItem: k => (ls.has(k) ? ls.get(k) : null) },
    NUBE: { hayToken: () => token }
  };
  if (escritorio) win.OPENBOQ_ESCRITORIO = {};
  win.window = win;
  const ctx = vm.createContext(win);
  let src = fuente;
  if (script !== 'https://cloud.umami.is/script.js') {
    src = src.replace("const SCRIPT = 'https://cloud.umami.is/script.js';", `const SCRIPT = '${script}';`);
  }
  if (websiteId !== 'bc0b7702-7c2c-4766-a3e3-3f22f3853979') {
    src = src.replace("const WEBSITE_ID = 'bc0b7702-7c2c-4766-a3e3-3f22f3853979';", `const WEBSITE_ID = '${websiteId}';`);
  }
  src += '\nwindow.METRICAS = METRICAS;';
  vm.runInContext(src, ctx);
  /* lo que se encoló para Umami antes de que cargue el script */
  const enviados = () => (win.__umamiQueue || []).map(a => {
    if (a.tipo === 'evento') {
      return { nombre: a.nombre, opc: null, props: a.props };
    }
    return {
      nombre: 'pageview',
      opc: { url: 'https://' + host + '/vista/' + a.v },
      props: { cuenta: token ? 'si' : 'no', interfaz: perfil && perfil.modo ? perfil.modo : 'sin elegir' }
    };
  });
  return { M: win.METRICAS, agregados, enviados, win };
}

console.log('== apagado donde no corresponde ==');
for (const [txt, o] of [['SCRIPT vacío', { script: '' }], ['WEBSITE_ID vacío', { websiteId: '' }],
  ['localhost', { host: 'localhost' }], ['127.0.0.1', { host: '127.0.0.1' }], ['escritorio', { escritorio: true }]]) {
  const a = armar(o);
  a.M.accion('nuevo'); a.M.vista('analisis');
  ok(!a.M.activo() && !a.agregados.length && !a.win.__umamiQueue, txt + ': no carga el script ni encola nada');
}

console.log('== en el sitio publicado ==');
const inv = armar();
ok(inv.M.activo() && inv.agregados.length === 1 && inv.agregados[0].src.includes('cloud.umami.is'),
  'carga el script de Umami una sola vez');
ok(inv.agregados[0]['data-website-id'] === 'bc0b7702-7c2c-4766-a3e3-3f22f3853979',
  'lleva el website-id correcto');
ok(inv.agregados[0]['data-exclude-hash'] === 'true' && inv.agregados[0]['data-before-send'] === 'openboqLimpiarEnvio',
  'el script no lee el fragmento de la dirección y pasa todo por el filtro');
const lim = inv.win.openboqLimpiarEnvio('event', { website: 'w', url: '/?code=abc&utm_source=facebook#access_token=eyJx.y.z&refresh_token=r',
  referrer: 'https://accounts.google.com/o?state=s#id_token=t' });
ok(lim.url === '/?utm_source=facebook' && lim.referrer === 'https://accounts.google.com/o' && lim.website === 'w',
  'el token de ingreso nunca sale; la campaña (utm) sí');
ok(!/token|code=|state=/.test(JSON.stringify(lim)) && inv.win.openboqLimpiarEnvio('event', null) === null, 'sin datos legibles no se manda nada');
inv.M.accion('nuevo');
inv.M.accion('exportarXlsSel');
inv.M.accion('borrarTodo');          // no está en la lista
inv.M.accion('<script>');            // basura
inv.M.vista('cronograma');
const e = inv.enviados();
ok(e.length === 3, `salen 3 envíos (2 acciones + 1 vista), salieron ${e.length}`);
ok(e[0].nombre === 'Proyecto nuevo' && e[1].nombre === 'Exportar Excel', 'nombres de evento de la lista');
ok(e[2].nombre === 'pageview' && e[2].opc.url === 'https://openboq.pages.dev/vista/cronograma',
  'la pestaña sale como página virtual /vista/cronograma');
ok(e.every(x => x.props.cuenta === 'no' && x.props.interfaz === 'sin elegir'),
  'invitado: cuenta=no, interfaz=sin elegir');

const conCuenta = armar({ token: true, perfil: { modo: 'simple' } });
conCuenta.M.accion('guardar');
const p = conCuenta.enviados()[0].props;
ok(p.cuenta === 'si' && p.interfaz === 'simple', 'con sesión: cuenta=si, interfaz=simple');
ok(Object.keys(p).sort().join() === 'cuenta,interfaz', 'no viaja ninguna otra marca');

console.log('== index.html ==');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const csp = (html.match(/Content-Security-Policy" content="([^"]+)"/) || [])[1] || '';
ok(/script-src[^;]*https:\/\/cloud\.umami\.is/.test(csp), 'la CSP deja cargar el script de cloud.umami.is');
ok(/connect-src[^;]*https:\/\/cloud\.umami\.is/.test(csp), 'la CSP deja mandar eventos a cloud.umami.is');
ok(/connect-src[^;]*https:\/\/gateway\.umami\.is/.test(csp), 'la CSP deja mandar eventos a gateway.umami.is');
ok(html.indexOf('js/metricas.js') > html.indexOf('js/nube.js'), 'metricas.js va después de nube.js');

console.log('== privacidad.html ==');
const priv = fs.readFileSync(path.join(dir, 'privacidad.html'), 'utf8');
ok(priv.includes('Umami Analytics'), 'la política de privacidad incluye la fila de Umami Analytics');

console.log('\n' + (errores.length ? 'PROBLEMAS:\n - ' + errores.join('\n - ') : 'SIN ERRORES'));
process.exit(errores.length ? 1 : 0);
