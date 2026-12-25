import { Grafo, grafoDesdeTexto } from './grafo.js';
import { Editor } from './editor.js';
import { ANCHO, ALTO, pintarEnCanvas } from './dibujo.js';
import { esconder, revelar } from './imagen.js';
import { EJEMPLOS, TABLAS } from './ejemplos.js';
import { dijkstra } from './algoritmos/dijkstra.js';
import { kruskal } from './algoritmos/kruskal.js';
import { johnson } from './algoritmos/johnson.js';
import { asignacion } from './algoritmos/asignacion.js';
import { transporte } from './algoritmos/transporte.js';
import { centroide } from './algoritmos/centroide.js';
import { ordenar, NOMBRES } from './algoritmos/orden.js';

const $ = (s) => document.querySelector(s);
const CLAVE = 'nodo-js-grafo';
const MODULOS = {
  dibujar: { corto: 'Dibujar', titulo: 'Dibuja un grafo', zona: 'grafo', texto: 'Crea nodos, únelos y ponles peso. El grafo se guarda en este navegador y sirve para los demás algoritmos.' },
  dijkstra: { corto: 'Dijkstra', titulo: 'Ruta más corta', zona: 'grafo', texto: 'Desde el origen, fija siempre el nodo más cercano que falta y revisa si sirve para acortar el camino hacia sus vecinos.' },
  kruskal: { corto: 'Kruskal', titulo: 'Árbol de expansión', zona: 'grafo', texto: 'Une todos los nodos gastando lo menos posible: toma las aristas en orden y descarta las que cerrarían un ciclo.' },
  johnson: { corto: 'Johnson', titulo: 'Ruta crítica', zona: 'grafo', texto: 'Calcula cuánto dura un proyecto y qué actividades no pueden atrasarse. Sobre cada nodo: tiempo más temprano | más tardío.' },
  asignacion: { corto: 'Asignación', titulo: 'Asignación', zona: 'tabla', texto: 'Reparte tareas entre personas, una para cada una, con el menor costo total. Deja una celda vacía si esa combinación no se permite.' },
  transporte: { corto: 'Transporte', titulo: 'Transporte', zona: 'tabla', texto: 'Decide cuánto enviar de cada origen a cada destino. Empieza por la esquina noroeste y mejora la solución con MODI.' },
  centroide: { corto: 'Centroide', titulo: 'Centro de gravedad', zona: 'grafo', texto: 'Une los puntos medios de los lados una y otra vez. El polígono se encoge hasta el centro de gravedad de los nodos.' },
  orden: { corto: 'Ordenar', titulo: 'Métodos de ordenamiento', zona: 'barras', texto: 'Compara cuánto trabaja cada método con la misma lista de números.' },
};
const AYUDAS = {
  mover: 'Arrastra un nodo para moverlo. Toca un nodo o una arista para cambiar su nombre o su peso.',
  nodo: 'Toca un espacio vacío para crear un nodo.',
  enlazar: 'Arrastra de un nodo a otro, o toca los dos. Si tocas dos veces el mismo, se crea un bucle.',
  borrar: 'Toca un nodo o una arista para borrarlo.',
};

let modulo = 'dijkstra';
let grafo = armar(EJEMPLOS.dijkstra);
let extremos = { origen: null, destino: null };
let historial = [];
let pasos = [];
let indice = 0;
let reloj = null;
let lista = [23, 7, 41, 15, 34, 3, 28, 19, 46, 11, 37, 5, 31, 25];
const tablas = { asignacion: TABLAS.asignacion(), transporte: TABLAS.transporte() };

const editor = new Editor($('#lienzo'), {
  leerGrafo: () => grafo,
  antesDeCambiar: guardarHistorial,
  alCambiar: grafoCambiado,
  alSeleccionar: mostrarInspector,
  dirigida: () => $('#dirigida').checked,
});

function armar({ nodos, aristas, dirigida }) {
  const g = new Grafo();
  for (const n of nodos) g.agregarNodo(...n);
  for (const [de, a, peso] of aristas) g.agregarArista(g.porNombre(de).id, g.porNombre(a).id, peso, dirigida);
  return g;
}

/* ---------- Grafo ---------- */

function guardarHistorial() {
  historial.push(JSON.stringify(grafo.aJSON()));
  if (historial.length > 60) historial.shift();
}

function reemplazarGrafo(nuevo, { conHistorial = true } = {}) {
  if (conHistorial) guardarHistorial();
  grafo = nuevo;
  editor.seleccion = null;
  mostrarInspector(null);
  grafoCambiado();
}

function grafoCambiado() {
  limpiarResultado();
  $('#texto').value = grafo.aTexto();
  $('#deshacer').disabled = !historial.length;
  $('#vacio').hidden = grafo.nodos.length > 0;
  try {
    localStorage.setItem(CLAVE, JSON.stringify(grafo.aJSON()));
  } catch { /* sin almacenamiento, el editor funciona igual */ }
  if (modulo === 'dijkstra') mostrarOpciones();
  editor.pintar();
}

function mostrarInspector(id) {
  const caja = $('#inspector');
  const nodo = grafo.nodo(id);
  const arista = grafo.arista(id);
  caja.hidden = !nodo && !arista;
  caja.replaceChildren();
  if (nodo) {
    const nombre = campo('Nombre', 'text', nodo.nombre, (v) => {
      const limpio = v.trim();
      if (!limpio || /->|--|:/.test(limpio)) throw new Error('Escribe un nombre sin flechas ni dos puntos.');
      const otro = grafo.porNombre(limpio);
      if (otro && otro !== nodo) throw new Error(`Ya existe un nodo llamado "${limpio}".`);
      nodo.nombre = limpio;
    });
    caja.append(el('h3', 'Nodo elegido'), nombre);
    if (editor.modo === 'nodo') enfocar(nombre);
  } else if (arista) {
    const peso = campo('Peso', 'number', arista.peso, (v) => {
      if (v === '' || !Number.isFinite(Number(v))) throw new Error('El peso debe ser un número.');
      arista.peso = Number(v);
    });
    const dirigida = el('label', '', 'casilla');
    const caja2 = Object.assign(document.createElement('input'), { type: 'checkbox', checked: arista.dirigida });
    caja2.addEventListener('change', () => { guardarHistorial(); arista.dirigida = caja2.checked; grafoCambiado(); });
    dirigida.append(caja2, ' Dirigida');
    const invertir = boton('Invertir sentido', () => { guardarHistorial(); [arista.de, arista.a] = [arista.a, arista.de]; grafoCambiado(); mostrarInspector(id); });
    caja.append(el('h3', `${grafo.nodo(arista.de).nombre} ${arista.dirigida ? '→' : '–'} ${grafo.nodo(arista.a).nombre}`), peso, dirigida, invertir);
    if (editor.modo === 'enlazar') enfocar(peso);
  }
}

// En pantallas táctiles, enfocar abriría el teclado encima del lienzo.
function enfocar(etiqueta) {
  if (!matchMedia('(pointer: fine)').matches) return;
  setTimeout(() => etiqueta.querySelector('input')?.select());
}

function campo(texto, tipo, valor, guardar) {
  const etiqueta = el('label', texto);
  const entrada = Object.assign(document.createElement('input'), { type: tipo, value: valor });
  if (tipo === 'number') entrada.step = 'any';
  entrada.addEventListener('change', () => {
    guardarHistorial();
    try {
      guardar(entrada.value);
      grafoCambiado();
    } catch (e) {
      historial.pop();
      entrada.value = valor;
      mostrarError(e.message);
    }
  });
  etiqueta.append(entrada);
  return etiqueta;
}

/* ---------- Módulos ---------- */

function armarLinea() {
  for (const [id, m] of Object.entries(MODULOS)) {
    const li = document.createElement('li');
    const a = Object.assign(document.createElement('a'), { href: `#${id}`, textContent: m.corto });
    li.append(a);
    $('#linea').append(li);
  }
}

function abrirModulo(id) {
  modulo = MODULOS[id] ? id : 'dijkstra';
  const m = MODULOS[modulo];
  document.querySelectorAll('#linea a').forEach((a) => {
    const activo = a.hash === `#${modulo}`;
    if (activo) {
      a.setAttribute('aria-current', 'page');
      const lista = $('#linea');
      lista.scrollLeft = a.parentElement.offsetLeft - lista.clientWidth / 2 + a.offsetWidth / 2;
    } else a.removeAttribute('aria-current');
  });
  $('#titulo').textContent = m.titulo;
  $('#explicacion').textContent = m.texto;
  for (const z of ['grafo', 'tabla', 'barras']) $(`#zona-${z}`).hidden = m.zona !== z;
  $('#datos').hidden = m.zona !== 'grafo';
  $('#inspector').hidden = m.zona !== 'grafo' || !editor.seleccion;
  limpiarResultado();
  mostrarOpciones();
  if (m.zona === 'tabla') pintarTablaEditable();
  if (m.zona === 'barras') pintarBarras({ valores: lista, mira: [], listos: 0 });
}

function mostrarOpciones() {
  const f = $('#opciones');
  f.replaceChildren();
  const ids = grafo.nodos.map((n) => n.id);
  if (modulo === 'dijkstra') {
    if (!ids.includes(extremos.origen)) extremos.origen = ids[0] ?? null;
    if (!ids.includes(extremos.destino)) extremos.destino = ids.at(-1) ?? null;
    for (const cual of ['origen', 'destino']) {
      f.append(selector(cual === 'origen' ? 'Desde' : 'Hasta', grafo.nodos.map((n) => [n.id, n.nombre]), extremos[cual], (v) => {
        extremos[cual] = v;
        calcular();
      }));
    }
    f.append(opciones([['min', 'Más corta'], ['max', 'Más larga']]));
  } else if (modulo === 'kruskal') f.append(opciones([['min', 'Mínimo'], ['max', 'Máximo']]));
  else if (modulo === 'asignacion' || modulo === 'transporte') f.append(opciones([['min', 'Menor costo'], ['max', 'Mayor ganancia']]));
  else if (modulo === 'orden') {
    f.append(selector('Método', Object.entries(NOMBRES), f.dataset.metodo ?? 'seleccion', (v) => { f.dataset.metodo = v; calcular(); }));
    const etiqueta = el('label', 'Números, separados por espacios o comas');
    const area = Object.assign(document.createElement('textarea'), { rows: 3, value: lista.join(' '), id: 'numeros' });
    etiqueta.append(area);
    f.append(etiqueta, boton('Lista al azar', () => {
      lista = Array.from({ length: 24 }, () => 1 + Math.floor(Math.random() * 99));
      area.value = lista.join(' ');
      limpiarResultado();
      pintarBarras({ valores: lista, mira: [], listos: 0 });
    }));
  }
  if (modulo !== 'dibujar') {
    const calcularBoton = boton('Calcular', () => {}, 'principal');
    calcularBoton.type = 'submit';
    f.append(calcularBoton);
  }
  f.append(boton('Cargar ejemplo', cargarEjemplo));
}

function cargarEjemplo() {
  if (TABLAS[modulo]) {
    tablas[modulo] = TABLAS[modulo]();
    pintarTablaEditable();
  } else if (EJEMPLOS[modulo]) {
    const ejemplo = EJEMPLOS[modulo];
    reemplazarGrafo(armar(ejemplo));
    $('#dirigida').checked = ejemplo.dirigida;
    if (ejemplo.origen) extremos = { origen: grafo.porNombre(ejemplo.origen).id, destino: grafo.porNombre(ejemplo.destino).id };
    mostrarOpciones();
  } else lista = [23, 7, 41, 15, 34, 3, 28, 19, 46, 11, 37, 5, 31, 25], $('#numeros').value = lista.join(' ');
  if (modulo !== 'dibujar') calcular();
}

const maximizar = () => $('#opciones [name=objetivo]:checked')?.value === 'max';

function calcular() {
  limpiarResultado();
  try {
    let s;
    let filas = [];
    if (modulo === 'dijkstra') {
      s = dijkstra(grafo, extremos.origen, extremos.destino, { maximizar: maximizar() });
      if (s.total === null) mostrarError(`No hay camino de ${grafo.nodo(extremos.origen).nombre} a ${grafo.nodo(extremos.destino).nombre}.`);
      else filas = [['Total', s.total], ['Ruta', s.ruta.map((id) => grafo.nodo(id).nombre).join(' → ')]];
    } else if (modulo === 'kruskal') {
      s = kruskal(grafo, { maximizar: maximizar() });
      filas = [['Total', s.total], ['Aristas', s.aristas.map((id) => nombreArista(id)).join(', ')]];
    } else if (modulo === 'johnson') {
      s = johnson(grafo);
      filas = [['Duración', s.total], ['Sin holgura', s.criticas.map((id) => nombreArista(id)).join(', ')]];
    } else if (modulo === 'centroide') {
      s = centroide(grafo.nodos);
      filas = [['Centro', `(${s.centro.x.toFixed(2)}, ${s.centro.y.toFixed(2)})`], ['Iteraciones', s.iteraciones]];
    } else if (modulo === 'asignacion') {
      const t = tablas.asignacion;
      s = asignacion(t.costos, { maximizar: maximizar() });
      filas = [['Total', s.total], ...s.pares.map(([i, j]) => [t.filas[i], `${t.columnas[j]} (${t.costos[i][j]})`])];
    } else if (modulo === 'transporte') {
      const t = tablas.transporte;
      s = transporte(t.costos, t.oferta, t.demanda, { maximizar: maximizar() });
      filas = [['Total', s.total], ['Al empezar', s.inicial]];
      if (s.relleno) filas.push(['Ajuste', s.relleno === 'destino' ? 'Sobra oferta: se agregó un destino ficticio sin costo.' : 'Falta oferta: se agregó un origen ficticio sin costo.']);
    } else if (modulo === 'orden') {
      const partes = $('#numeros').value.split(/[\s,;]+/).filter(Boolean).map(Number);
      if (partes.length > 60) throw new Error('Usa como máximo 60 números para poder ver las barras.');
      s = ordenar(partes, $('#opciones').dataset.metodo ?? 'seleccion');
      lista = partes;
      filas = [['Comparaciones', s.compara], ['Movimientos', s.mueve], ['Resultado', s.lista.join(' ')]];
    } else return;
    if (filas.length) mostrarResultado(filas);
    pasos = s.pasos;
    $('#paso').max = pasos.length - 1;
    $('#reproductor').hidden = !pasos.length;
    if (pasos.length) irA(pasos.length - 1);
  } catch (e) {
    mostrarError(e.message);
  }
}

const nombreArista = (id) => {
  const a = grafo.arista(id);
  return `${grafo.nodo(a.de).nombre} – ${grafo.nodo(a.a).nombre}`;
};

function limpiarResultado() {
  detener();
  pasos = [];
  editor.paso = null;
  $('#error').hidden = true;
  $('#resultado').hidden = true;
  $('#reproductor').hidden = true;
  $('#tabla-paso').replaceChildren();
  if (MODULOS[modulo].zona === 'grafo') editor.pintar();
}

function mostrarError(texto) {
  $('#error').textContent = texto;
  $('#error').hidden = false;
}

function mostrarResultado(filas) {
  const dl = document.createElement('dl');
  for (const [k, v] of filas) dl.append(el('dt', k), el('dd', String(v)));
  $('#resultado').replaceChildren(dl);
  $('#resultado').hidden = false;
}

/* ---------- Reproductor ---------- */

function irA(i) {
  indice = Math.max(0, Math.min(pasos.length - 1, i));
  const p = pasos[indice];
  $('#paso').value = indice;
  $('#numero').textContent = `${indice + 1} de ${pasos.length}`;
  $('#texto-paso').textContent = p.texto;
  $('#anterior').disabled = indice === 0;
  $('#proximo').disabled = indice === pasos.length - 1;
  const zona = MODULOS[modulo].zona;
  if (zona === 'grafo') {
    editor.paso = p;
    editor.pintar();
  } else if (zona === 'tabla') pintarPasoTabla(p);
  else pintarBarras(p);
}

function reproducir() {
  if (reloj) return detener();
  if (indice === pasos.length - 1) irA(0);
  $('#reproducir').textContent = 'Pausar';
  // Mientras se reproduce no se lee cada paso en voz alta: iría siempre atrasado.
  $('#texto-paso').setAttribute('aria-live', 'off');
  const avanzar = () => {
    irA(indice + 1);
    if (indice >= pasos.length - 1) return detener();
    reloj = setTimeout(avanzar, demora());
  };
  reloj = setTimeout(avanzar, demora());
}

function demora() {
  const v = Number($('#velocidad').value);
  return modulo === 'orden' ? 420 / v ** 1.3 : 2400 / v;
}

function detener() {
  clearTimeout(reloj);
  reloj = null;
  $('#reproducir').textContent = 'Reproducir';
  $('#texto-paso').setAttribute('aria-live', 'polite');
}

/* ---------- Tablas ---------- */

function pintarTablaEditable() {
  const t = tablas[modulo];
  const conCantidades = modulo === 'transporte';
  const tabla = document.createElement('table');
  const cabeza = tabla.createTHead().insertRow();
  cabeza.append(document.createElement('td'));
  t.columnas.forEach((c, j) => cabeza.append(celda('th', 'text', c, `Nombre de la columna ${j + 1}`, (v) => { t.columnas[j] = v; })));
  if (conCantidades) cabeza.append(el('th', 'Oferta'));
  const cuerpo = tabla.createTBody();
  t.filas.forEach((f, i) => {
    const tr = cuerpo.insertRow();
    tr.append(celda('th', 'text', f, `Nombre de la fila ${i + 1}`, (v) => { t.filas[i] = v; }));
    t.costos[i].forEach((c, j) => tr.append(celda('td', 'number', c, `${f}, ${t.columnas[j]}`, (v) => { t.costos[i][j] = v; })));
    if (conCantidades) tr.append(celda('td', 'number', t.oferta[i], `Oferta de ${f}`, (v) => { t.oferta[i] = v; }, 'cantidad'));
  });
  if (conCantidades) {
    const tr = cuerpo.insertRow();
    tr.append(el('th', 'Demanda'));
    t.demanda.forEach((d, j) => tr.append(celda('td', 'number', d, `Demanda de ${t.columnas[j]}`, (v) => { t.demanda[j] = v; }, 'cantidad')));
    tr.append(document.createElement('td'));
  }
  const cambiar = (accion) => () => {
    accion();
    limpiarResultado();
    pintarTablaEditable();
  };
  const barra = el('div', '', 'barra');
  const masFila = boton('Agregar fila', cambiar(() => { t.filas.push(`Fila ${t.filas.length + 1}`); t.costos.push(t.columnas.map(() => 0)); t.oferta?.push(0); }));
  const menosFila = boton('Quitar fila', cambiar(() => { t.filas.pop(); t.costos.pop(); t.oferta?.pop(); }));
  const masColumna = boton('Agregar columna', cambiar(() => { t.columnas.push(`Col ${t.columnas.length + 1}`); t.costos.forEach((f) => f.push(0)); t.demanda?.push(0); }));
  const menosColumna = boton('Quitar columna', cambiar(() => { t.columnas.pop(); t.costos.forEach((f) => f.pop()); t.demanda?.pop(); }));
  masFila.disabled = t.filas.length >= 12;
  masColumna.disabled = t.columnas.length >= 12;
  menosFila.disabled = t.filas.length <= 1;
  menosColumna.disabled = t.columnas.length <= 1;
  barra.append(masFila, menosFila, masColumna, menosColumna);
  if (modulo === 'asignacion') barra.append(boton('Tomar del grafo', tomarDelGrafo));
  barra.append(boton('Ver como grafo', verComoGrafo));
  const desliza = el('div', '', 'desliza');
  desliza.append(tabla);
  $('#zona-tabla').replaceChildren(barra, desliza);
}

function celda(etiqueta, tipo, valor, nombre, guardar, clase = '') {
  const c = document.createElement(etiqueta);
  c.className = clase;
  const e = Object.assign(document.createElement('input'), { type: tipo, value: valor ?? '' });
  if (tipo === 'number') e.step = 'any';
  e.setAttribute('aria-label', nombre);
  e.addEventListener('input', () => {
    guardar(tipo === 'number' ? (e.value === '' ? null : Number(e.value)) : e.value);
    limpiarResultado();
  });
  c.append(e);
  return c;
}

// Orígenes: nodos de los que salen aristas dirigidas. Destinos: nodos a los que solo llegan.
function tomarDelGrafo() {
  const salen = new Set(grafo.aristas.map((a) => a.de));
  const llegan = new Set(grafo.aristas.map((a) => a.a));
  if (!grafo.aristas.length || grafo.aristas.some((a) => !a.dirigida) || [...salen].some((id) => llegan.has(id))) {
    return mostrarError('El grafo debe tener aristas dirigidas que vayan de un grupo de nodos a otro.');
  }
  const [f, c] = [[...salen], [...llegan]];
  if (f.length > 12 || c.length > 12) return mostrarError('La tabla admite hasta 12 filas y 12 columnas.');
  const costos = f.map((i) => c.map((j) => grafo.aristas.find((a) => a.de === i && a.a === j)?.peso ?? null));
  tablas.asignacion = { filas: f.map((id) => grafo.nodo(id).nombre), columnas: c.map((id) => grafo.nodo(id).nombre), costos };
  limpiarResultado();
  pintarTablaEditable();
}

function verComoGrafo() {
  const t = tablas[modulo];
  const g = new Grafo();
  try {
    const poner = (nombres, x) => nombres.map((n, i) => g.agregarNodo(n.trim(), x, Math.round((ALTO * (i + 0.7)) / (nombres.length + 0.4))).id);
    const f = poner(t.filas, 170);
    const c = poner(t.columnas, 830);
    t.costos.forEach((fila, i) => fila.forEach((v, j) => v !== null && g.agregarArista(f[i], c[j], v, true)));
  } catch {
    return mostrarError('Para dibujarla, cada fila y cada columna necesita un nombre distinto.');
  }
  reemplazarGrafo(g);
  location.hash = '#dibujar';
}

function pintarPasoTabla(p) {
  const t = tablas[modulo];
  const esPar = (l, i, j) => l?.some(([a, b]) => a === i && b === j);
  const tabla = document.createElement('table');
  const cabeza = tabla.createTHead().insertRow();
  cabeza.append(document.createElement('td'));
  p.matriz[0].forEach((_, j) => cabeza.append(el('th', t.columnas[j] ?? 'Ficticio')));
  const cuerpo = tabla.createTBody();
  p.matriz.forEach((fila, i) => {
    const tr = cuerpo.insertRow();
    tr.append(el('th', t.filas[i] ?? 'Ficticio'));
    fila.forEach((v, j) => {
      const k = p.ciclo?.findIndex(([a, b]) => a === i && b === j) ?? -1;
      const vacia = modulo === 'transporte' && !v && !esPar(p.base, i, j);
      const td = el('td', vacia ? '·' : String(v));
      if (esPar(p.marcadas, i, j) || (p.final && v)) td.classList.add('marcada');
      if (p.filasTapadas?.includes(i)) td.classList.add('tapada-fila');
      if (p.columnasTapadas?.includes(j)) td.classList.add('tapada-columna');
      if (p.actual?.[0] === i && p.actual[1] === j) td.classList.add('actual');
      if (k >= 0) td.append(el('small', k % 2 ? ' −' : ' +'));
      tr.append(td);
    });
  });
  const desliza = el('div', '', 'desliza');
  desliza.append(tabla);
  $('#tabla-paso').replaceChildren(desliza);
}

/* ---------- Barras ---------- */

function pintarBarras({ valores, mira, tipo, listos }) {
  const base = Math.min(0, ...valores);
  const alto = Math.max(1, ...valores) - base;
  $('#barras').setAttribute('aria-label', `Lista: ${valores.join(', ')}`);
  $('#barras').replaceChildren(...valores.map((v, i) => {
    const b = el('div', '', mira.includes(i) ? tipo : i < listos ? 'lista' : '');
    b.style.height = `${4 + (96 * (v - base)) / alto}%`;
    if (valores.length <= 30) b.append(el('span', String(v)));
    return b;
  }));
}

/* ---------- Archivos ---------- */

function descargar(blob, nombre) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: nombre });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function descargarImagen() {
  const lienzo = Object.assign(document.createElement('canvas'), { width: ANCHO * 2, height: ALTO * 2 });
  const ctx = lienzo.getContext('2d', { alpha: false });
  ctx.scale(2, 2);
  pintarEnCanvas(ctx, grafo, editor.paso ?? {});
  const datos = ctx.getImageData(0, 0, lienzo.width, lienzo.height);
  esconder(datos.data, JSON.stringify(grafo.aJSON()));
  ctx.putImageData(datos, 0, 0);
  // toBlob trabaja en segundo plano y en Chrome a veces no llega a responder; toDataURL es inmediato.
  const binario = atob(lienzo.toDataURL('image/png').split(',')[1]);
  descargar(new Blob([Uint8Array.from(binario, (c) => c.charCodeAt(0))], { type: 'image/png' }), 'grafo.png');
}

async function abrirArchivo(archivo) {
  let texto;
  if (archivo.type.startsWith('image/')) {
    const imagen = await createImageBitmap(archivo, { colorSpaceConversion: 'none' });
    const lienzo = Object.assign(document.createElement('canvas'), { width: imagen.width, height: imagen.height });
    const ctx = lienzo.getContext('2d', { alpha: false });
    ctx.drawImage(imagen, 0, 0);
    texto = revelar(ctx.getImageData(0, 0, imagen.width, imagen.height).data);
    if (!texto) throw new Error('Esta imagen no tiene un grafo guardado. Usa el PNG original: al enviarlo por chat suele perder los datos.');
  } else texto = await archivo.text();
  let datos;
  try {
    datos = JSON.parse(texto);
  } catch {
    throw new Error('El archivo no contiene un grafo.');
  }
  reemplazarGrafo(Grafo.desdeJSON(datos));
}

function verMatriz() {
  const tabla = document.createElement('table');
  const m = grafo.matriz();
  const suma = (l) => Math.round(l.reduce((s, v) => s + v, 0) * 1000) / 1000;
  const cabeza = tabla.createTHead().insertRow();
  cabeza.append(document.createElement('td'), ...grafo.nodos.map((n) => el('th', n.nombre)), el('th', 'Suma'));
  const cuerpo = tabla.createTBody();
  m.forEach((f, i) => cuerpo.insertRow().append(el('th', grafo.nodos[i].nombre), ...f.map((v) => el('td', v ? String(v) : '·')), el('td', String(suma(f)), 'cantidad')));
  if (m.length) cuerpo.insertRow().append(el('th', 'Suma'), ...m.map((_, j) => el('td', String(suma(m.map((f) => f[j]))), 'cantidad')), document.createElement('td'));
  $('#matriz').replaceChildren(m.length ? tabla : el('p', 'Todavía no hay nodos.'));
  $('#dialogo').showModal();
}

/* ---------- Piezas de interfaz ---------- */

function el(etiqueta, texto = '', clase = '') {
  const e = document.createElement(etiqueta);
  e.textContent = texto;
  if (clase) e.className = clase;
  return e;
}

function boton(texto, accion, clase = '') {
  const b = el('button', texto, clase);
  b.type = 'button';
  b.addEventListener('click', accion);
  return b;
}

function selector(texto, pares, valor, alCambiar) {
  const etiqueta = el('label', texto);
  const s = document.createElement('select');
  for (const [v, t] of pares) s.append(new Option(t, v, false, v === valor));
  s.addEventListener('change', () => alCambiar(s.value));
  etiqueta.append(s);
  return etiqueta;
}

function opciones(pares) {
  const grupo = el('div', '', 'grupo');
  grupo.setAttribute('role', 'radiogroup');
  grupo.setAttribute('aria-label', 'Objetivo');
  pares.forEach(([v, t], i) => {
    const etiqueta = document.createElement('label');
    const r = Object.assign(document.createElement('input'), { type: 'radio', name: 'objetivo', value: v, checked: v === (objetivo[modulo] ?? pares[0][0]) });
    r.addEventListener('change', () => { objetivo[modulo] = v; calcular(); });
    etiqueta.append(r, el('span', t));
    grupo.append(etiqueta);
  });
  return grupo;
}
const objetivo = {};

/* ---------- Eventos ---------- */

$('#opciones').addEventListener('submit', (e) => { e.preventDefault(); calcular(); });
document.querySelectorAll('[name=modo]').forEach((r) => r.addEventListener('change', () => {
  editor.cambiarModo(r.value);
  $('#ayuda').textContent = AYUDAS[r.value];
}));
$('#deshacer').addEventListener('click', deshacer);
$('#vaciar').addEventListener('click', () => reemplazarGrafo(new Grafo()));
$('#aplicar').addEventListener('click', () => {
  try {
    reemplazarGrafo(grafoDesdeTexto($('#texto').value, grafo, ANCHO, ALTO));
  } catch (e) {
    mostrarError(e.message);
  }
});
$('#descargar-png').addEventListener('click', () => {
  try {
    descargarImagen();
  } catch (e) {
    mostrarError(e.message);
  }
});
$('#descargar-json').addEventListener('click', () => descargar(new Blob([JSON.stringify(grafo.aJSON(), null, 2)], { type: 'application/json' }), 'grafo.json'));
$('#abrir').addEventListener('click', () => $('#archivo').click());
$('#archivo').addEventListener('change', async (e) => {
  const [archivo] = e.target.files;
  e.target.value = '';
  if (!archivo) return;
  try {
    await abrirArchivo(archivo);
  } catch (error) {
    mostrarError(error.message);
  }
});
$('#ver-matriz').addEventListener('click', verMatriz);
$('#anterior').addEventListener('click', () => { detener(); irA(indice - 1); });
$('#proximo').addEventListener('click', () => { detener(); irA(indice + 1); });
$('#paso').addEventListener('input', (e) => { detener(); irA(Number(e.target.value)); });
$('#reproducir').addEventListener('click', reproducir);
window.addEventListener('hashchange', () => abrirModulo(location.hash.slice(1)));
window.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !e.target.matches('input, textarea')) {
    e.preventDefault();
    deshacer();
  }
});

function deshacer() {
  const anterior = historial.pop();
  if (anterior) {
    // Se restaura tal cual, con los mismos identificadores, para no perder el origen y el destino elegidos.
    const { nodos, aristas } = JSON.parse(anterior);
    reemplazarGrafo(new Grafo(nodos, aristas), { conHistorial: false });
  }
}

/* ---------- Inicio ---------- */

let guardado = null;
try {
  guardado = localStorage.getItem(CLAVE);
  if (guardado) grafo = Grafo.desdeJSON(JSON.parse(guardado));
} catch {
  guardado = null;
}
armarLinea();
$('#ayuda').textContent = AYUDAS.mover;
if (!guardado) extremos = { origen: grafo.porNombre(EJEMPLOS.dijkstra.origen).id, destino: grafo.porNombre(EJEMPLOS.dijkstra.destino).id };
$('#texto').value = grafo.aTexto();
$('#vacio').hidden = grafo.nodos.length > 0;
editor.cambiarModo('mover');
abrirModulo(location.hash.slice(1) || 'dijkstra');
if (!guardado && modulo === 'dijkstra') calcular();
