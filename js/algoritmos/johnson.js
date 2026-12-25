import { ordenTopologico } from '../grafo.js';
import { redondear } from './dijkstra.js';

// Ruta crítica: tiempo más temprano y más tardío de cada nodo, y holgura de cada actividad.
export function johnson(grafo) {
  if (!grafo.aristas.length) throw new Error('Dibuja al menos una actividad (una arista).');
  if (grafo.aristas.some((a) => !a.dirigida)) throw new Error('La ruta crítica necesita que todas las aristas sean dirigidas.');
  if (grafo.aristas.some((a) => a.peso < 0)) throw new Error('Una actividad no puede durar menos que cero.');
  const orden = ordenTopologico(grafo);
  if (!orden) throw new Error('Hay un ciclo: una actividad terminaría dependiendo de sí misma.');
  const nombre = (id) => grafo.nodo(id).nombre;
  const temprano = new Map(orden.map((id) => [id, 0]));
  const tardio = new Map();
  const pasos = [];
  const etiquetas = (vistos) => Object.fromEntries(vistos.map((id) => [id, `${redondear(temprano.get(id))} | ${tardio.has(id) ? redondear(tardio.get(id)) : '–'}`]));

  orden.forEach((id, i) => {
    for (const a of grafo.aristas) if (a.a === id) temprano.set(id, Math.max(temprano.get(id), temprano.get(a.de) + a.peso));
    const vistos = orden.slice(0, i + 1);
    pasos.push({
      texto: `Ida: ${nombre(id)} puede empezar, como mínimo, en ${redondear(temprano.get(id))}.`,
      nodos: { ...Object.fromEntries(vistos.map((v) => [v, 'visto'])), [id]: 'actual' },
      aristas: {},
      etiquetas: etiquetas(vistos),
    });
  });
  const total = Math.max(...temprano.values());

  for (const id of [...orden].reverse()) {
    tardio.set(id, total);
    for (const a of grafo.aristas) if (a.de === id) tardio.set(id, Math.min(tardio.get(id), tardio.get(a.a) - a.peso));
    pasos.push({
      texto: `Vuelta: ${nombre(id)} puede atrasarse, como máximo, hasta ${redondear(tardio.get(id))}.`,
      nodos: { ...Object.fromEntries([...tardio.keys()].map((v) => [v, 'visto'])), [id]: 'actual' },
      aristas: {},
      etiquetas: etiquetas(orden),
    });
  }

  const holguras = grafo.aristas.map((a) => ({ id: a.id, holgura: redondear(tardio.get(a.a) - temprano.get(a.de) - a.peso) }));
  const criticas = holguras.filter((h) => h.holgura === 0).map((h) => h.id);
  const nodos = {};
  for (const id of criticas) {
    nodos[grafo.arista(id).de] = 'resultado';
    nodos[grafo.arista(id).a] = 'resultado';
  }
  pasos.push({
    texto: `Duración total: ${redondear(total)}. Las actividades marcadas no tienen holgura: si una se atrasa, se atrasa todo.`,
    nodos,
    aristas: Object.fromEntries(criticas.map((id) => [id, 'resultado'])),
    etiquetas: etiquetas(orden),
    notas: Object.fromEntries(holguras.map((h) => [h.id, `h = ${h.holgura}`])),
  });
  return { total: redondear(total), temprano, tardio, holguras, criticas, pasos };
}
