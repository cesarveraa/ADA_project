import { redondear } from './dijkstra.js';

// Trata todas las aristas como no dirigidas. Si el grafo no es conexo, devuelve un bosque.
export function kruskal(grafo, { maximizar = false } = {}) {
  if (!grafo.nodos.length) throw new Error('Dibuja al menos un nodo.');
  const padre = new Map(grafo.nodos.map((n) => [n.id, n.id]));
  const raiz = (id) => {
    while (padre.get(id) !== id) {
      padre.set(id, padre.get(padre.get(id)));
      id = padre.get(id);
    }
    return id;
  };
  const nombre = (id) => grafo.nodo(id).nombre;
  const orden = [...grafo.aristas].sort((x, y) => (maximizar ? y.peso - x.peso : x.peso - y.peso));
  const elegidas = [];
  const estado = {};
  const pasos = [];
  let total = 0;
  const marcar = () => Object.fromEntries(elegidas.flatMap((a) => [[a.de, 'resultado'], [a.a, 'resultado']]));

  for (const a of orden) {
    if (elegidas.length === grafo.nodos.length - 1) break;
    const x = raiz(a.de);
    const y = raiz(a.a);
    const tramo = `${nombre(a.de)} – ${nombre(a.a)} (${a.peso})`;
    if (x === y) {
      estado[a.id] = 'descartado';
      pasos.push({ texto: `Se descarta ${tramo}: cerraría un ciclo.`, nodos: marcar(), aristas: { ...estado } });
    } else {
      padre.set(x, y);
      elegidas.push(a);
      estado[a.id] = 'resultado';
      total += a.peso;
      pasos.push({ texto: `Se toma ${tramo}. Suma: ${redondear(total)}.`, nodos: marcar(), aristas: { ...estado } });
    }
  }
  const conexo = elegidas.length === grafo.nodos.length - 1;
  pasos.push({
    texto: conexo
      ? `Árbol completo con ${elegidas.length} aristas. Total: ${redondear(total)}.`
      : `El grafo no es conexo: quedan ${grafo.nodos.length - elegidas.length} partes separadas. Total: ${redondear(total)}.`,
    nodos: marcar(),
    aristas: { ...estado },
  });
  return { total: redondear(total), aristas: elegidas.map((a) => a.id), conexo, pasos };
}
