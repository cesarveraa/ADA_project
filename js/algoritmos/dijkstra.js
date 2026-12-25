import { ordenTopologico } from '../grafo.js';

// Cada paso guarda una foto del estado para poder recorrer la ejecución hacia adelante y hacia atrás.
export function dijkstra(grafo, origen, destino, { maximizar = false } = {}) {
  if (!grafo.nodo(origen) || !grafo.nodo(destino)) throw new Error('Elige un nodo de origen y uno de destino.');
  return maximizar ? rutaMasLarga(grafo, origen, destino) : rutaMasCorta(grafo, origen, destino);
}

function rutaMasCorta(grafo, origen, destino) {
  const negativa = grafo.aristas.find((a) => a.peso < 0);
  if (negativa) throw new Error('Dijkstra no acepta pesos negativos.');
  const nombre = (id) => grafo.nodo(id).nombre;
  const dist = new Map(grafo.nodos.map((n) => [n.id, Infinity]));
  const previo = new Map();
  const cerrados = new Set();
  const pasos = [];
  dist.set(origen, 0);

  for (;;) {
    let actual = null;
    for (const [id, d] of dist) if (!cerrados.has(id) && d < (actual === null ? Infinity : dist.get(actual))) actual = id;
    if (actual === null) break;
    cerrados.add(actual);
    const mejoras = [];
    for (const { nodo, arista } of grafo.vecinos(actual)) {
      const d = dist.get(actual) + arista.peso;
      if (!cerrados.has(nodo) && d < dist.get(nodo)) {
        dist.set(nodo, d);
        previo.set(nodo, { nodo: actual, arista: arista.id });
        mejoras.push(`${nombre(nodo)} = ${redondear(d)}`);
      }
    }
    pasos.push(foto(grafo, dist, previo, cerrados, actual, `Se fija ${nombre(actual)} con ${redondear(dist.get(actual))}. ` +
      (mejoras.length ? `Mejora: ${mejoras.join(', ')}.` : 'Ningún vecino mejora.')));
    if (actual === destino) break;
  }
  return cerrar(grafo, pasos, dist, previo, cerrados, origen, destino);
}

// La ruta más larga solo está bien definida si no hay ciclos: se recorre en orden topológico.
function rutaMasLarga(grafo, origen, destino) {
  if (grafo.aristas.some((a) => !a.dirigida)) throw new Error('Para maximizar, todas las aristas deben ser dirigidas.');
  const orden = ordenTopologico(grafo);
  if (!orden) throw new Error('Para maximizar, el grafo no puede tener ciclos.');
  const nombre = (id) => grafo.nodo(id).nombre;
  const dist = new Map(grafo.nodos.map((n) => [n.id, -Infinity]));
  const previo = new Map();
  const cerrados = new Set();
  const pasos = [];
  dist.set(origen, 0);
  for (const actual of orden) {
    if (dist.get(actual) === -Infinity) continue;
    cerrados.add(actual);
    const mejoras = [];
    for (const { nodo, arista } of grafo.vecinos(actual)) {
      const d = dist.get(actual) + arista.peso;
      if (d > dist.get(nodo)) {
        dist.set(nodo, d);
        previo.set(nodo, { nodo: actual, arista: arista.id });
        mejoras.push(`${nombre(nodo)} = ${redondear(d)}`);
      }
    }
    pasos.push(foto(grafo, dist, previo, cerrados, actual, `Se fija ${nombre(actual)} con ${redondear(dist.get(actual))}. ` +
      (mejoras.length ? `Aumenta: ${mejoras.join(', ')}.` : 'Ningún vecino aumenta.')));
    if (actual === destino) break;
  }
  return cerrar(grafo, pasos, dist, previo, cerrados, origen, destino);
}

function foto(grafo, dist, previo, cerrados, actual, texto) {
  const nodos = {};
  const etiquetas = {};
  for (const n of grafo.nodos) {
    const d = dist.get(n.id);
    etiquetas[n.id] = Number.isFinite(d) ? String(redondear(d)) : '∞';
    if (n.id === actual) nodos[n.id] = 'actual';
    else if (cerrados.has(n.id)) nodos[n.id] = 'visto';
  }
  const aristas = {};
  for (const { arista } of previo.values()) aristas[arista] = 'visto';
  return { texto, nodos, aristas, etiquetas };
}

function cerrar(grafo, pasos, dist, previo, cerrados, origen, destino) {
  const total = dist.get(destino);
  if (!Number.isFinite(total)) return { total: null, ruta: [], pasos };
  const ruta = [destino];
  const usadas = [];
  while (ruta[0] !== origen) {
    const p = previo.get(ruta[0]);
    ruta.unshift(p.nodo);
    usadas.unshift(p.arista);
  }
  const final = foto(grafo, dist, new Map(), cerrados, null, '');
  for (const id of ruta) final.nodos[id] = 'resultado';
  for (const id of usadas) final.aristas[id] = 'resultado';
  final.texto = `Ruta: ${ruta.map((id) => grafo.nodo(id).nombre).join(' → ')}. Total: ${redondear(total)}.`;
  return { total: redondear(total), ruta, pasos: [...pasos, final] };
}

// Sumar 0 convierte -0 en 0.
export const redondear = (n) => Math.round(n * 1000) / 1000 + 0;
