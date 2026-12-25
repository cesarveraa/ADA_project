import { redondear } from './dijkstra.js';

// Método húngaro con las matrices intermedias. Una celda null significa que esa asignación no está permitida.
export function asignacion(costos, { maximizar = false } = {}) {
  const filas = costos.length;
  const columnas = costos[0]?.length ?? 0;
  if (!filas || !columnas) throw new Error('La tabla está vacía.');
  const valores = costos.flat().filter((v) => v !== null);
  if (!valores.length) throw new Error('No hay ninguna asignación permitida.');
  if (valores.some((v) => !Number.isFinite(v))) throw new Error('Todos los costos deben ser números.');

  const n = Math.max(filas, columnas);
  const mayor = Math.max(...valores);
  const menor = Math.min(...valores);
  const prohibido = (mayor - menor + 1) * (n + 1);
  // Todo se lleva a "minimizar desde cero"; las filas o columnas de relleno cuestan cero.
  let m = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => {
      if (i >= filas || j >= columnas) return 0;
      if (costos[i][j] === null) return prohibido;
      return maximizar ? mayor - costos[i][j] : costos[i][j] - menor;
    }),
  );
  const pasos = [];
  const anotar = (texto, extra = {}) => pasos.push({ texto, matriz: m.map((f) => f.map(redondear)), ...extra });
  anotar(maximizar ? `Para maximizar, cada valor se resta de ${mayor}, el mayor de la tabla.` : `Se resta ${menor}, el menor de la tabla, a cada valor.`);

  m = m.map((f) => { const k = Math.min(...f); return f.map((v) => v - k); });
  anotar('A cada fila se le resta su menor valor.');
  const minimos = m[0].map((_, j) => Math.min(...m.map((f) => f[j])));
  m = m.map((f) => f.map((v, j) => v - minimos[j]));
  anotar('A cada columna se le resta su menor valor.');

  let pareja;
  for (;;) {
    pareja = emparejar(m);
    const { filasTapadas, columnasTapadas } = cubrir(m, pareja);
    const lineas = filasTapadas.size + columnasTapadas.size;
    if (lineas === n) break;
    let k = Infinity;
    m.forEach((f, i) => f.forEach((v, j) => { if (!filasTapadas.has(i) && !columnasTapadas.has(j)) k = Math.min(k, v); }));
    anotar(`Los ceros se cubren con ${lineas} ${lineas === 1 ? 'línea' : 'líneas'} y hacen falta ${n}. El menor valor sin cubrir es ${redondear(k)}.`, {
      filasTapadas: [...filasTapadas], columnasTapadas: [...columnasTapadas],
    });
    m = m.map((f, i) => f.map((v, j) => v - (filasTapadas.has(i) ? 0 : k) + (columnasTapadas.has(j) ? k : 0)));
    anotar(`Se resta ${redondear(k)} a lo que no está cubierto y se suma en los cruces.`);
  }

  const pares = [];
  for (let i = 0; i < filas; i++) if (pareja[i] < columnas) pares.push([i, pareja[i]]);
  if (pares.some(([i, j]) => costos[i][j] === null)) throw new Error('No hay forma de asignar a todos sin usar una celda no permitida.');
  const total = redondear(pares.reduce((s, [i, j]) => s + costos[i][j], 0));
  anotar(`Hay un cero independiente por fila: esa es la asignación. Total: ${total}.`, { marcadas: pareja.map((j, i) => [i, j]) });
  return { total, pares, pasos };
}

const esCero = (v) => Math.abs(v) < 1e-9;

// Máximo de ceros independientes: pareja[i] es la columna de la fila i, o -1.
function emparejar(m) {
  const n = m.length;
  const deColumna = Array(n).fill(-1);
  const intentar = (i, vistas) => {
    for (let j = 0; j < n; j++) {
      if (!esCero(m[i][j]) || vistas.has(j)) continue;
      vistas.add(j);
      if (deColumna[j] === -1 || intentar(deColumna[j], vistas)) {
        deColumna[j] = i;
        return true;
      }
    }
    return false;
  };
  for (let i = 0; i < n; i++) intentar(i, new Set());
  const pareja = Array(n).fill(-1);
  deColumna.forEach((i, j) => { if (i !== -1) pareja[i] = j; });
  return pareja;
}

// Teorema de König: con el emparejamiento máximo se obtiene la menor cantidad de líneas.
function cubrir(m, pareja) {
  const n = m.length;
  const deColumna = Array(n).fill(-1);
  pareja.forEach((j, i) => { if (j !== -1) deColumna[j] = i; });
  const filasVistas = new Set(pareja.flatMap((j, i) => (j === -1 ? [i] : [])));
  const columnasTapadas = new Set();
  const cola = [...filasVistas];
  while (cola.length) {
    const i = cola.pop();
    for (let j = 0; j < n; j++) {
      if (!esCero(m[i][j]) || columnasTapadas.has(j)) continue;
      columnasTapadas.add(j);
      if (deColumna[j] !== -1 && !filasVistas.has(deColumna[j])) {
        filasVistas.add(deColumna[j]);
        cola.push(deColumna[j]);
      }
    }
  }
  const filasTapadas = new Set(Array.from({ length: n }, (_, i) => i).filter((i) => !filasVistas.has(i)));
  return { filasTapadas, columnasTapadas };
}
