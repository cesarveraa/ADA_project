import { redondear } from './dijkstra.js';

// Esquina noroeste para la primera solución y MODI para mejorarla hasta el óptimo.
export function transporte(costos, oferta, demanda, { maximizar = false } = {}) {
  const numeros = [...costos.flat(), ...oferta, ...demanda];
  if (!oferta.length || !demanda.length) throw new Error('La tabla está vacía.');
  if (numeros.some((v) => typeof v !== 'number' || !Number.isFinite(v))) throw new Error('Completa todos los costos, ofertas y demandas.');
  if ([...oferta, ...demanda].some((v) => v < 0)) throw new Error('La oferta y la demanda no pueden ser negativas.');

  const o = [...oferta];
  const d = [...demanda];
  const c = costos.map((f) => f.map((v) => (maximizar ? -v : v)));
  const sumaO = redondear(suma(o));
  const sumaD = redondear(suma(d));
  if (!sumaO || !sumaD) throw new Error('La oferta y la demanda deben sumar más que cero.');
  let relleno = null;
  if (sumaO > sumaD) {
    d.push(redondear(sumaO - sumaD));
    c.forEach((f) => f.push(0));
    relleno = 'destino';
  } else if (sumaD > sumaO) {
    o.push(redondear(sumaD - sumaO));
    c.push(d.map(() => 0));
    relleno = 'origen';
  }
  const m = o.length;
  const n = d.length;
  const x = c.map((f) => f.map(() => 0));
  const base = new Set();
  const clave = (i, j) => i * n + j;
  const costo = () => redondear(suma(x.flatMap((f, i) => f.map((v, j) => v * c[i][j]))) * (maximizar ? -1 : 1));
  const pasos = [];
  const anotar = (texto, extra = {}) =>
    pasos.push({ texto, matriz: x.map((f) => f.map(redondear)), base: [...base].map((k) => [Math.floor(k / n), k % n]), ...extra });

  const restoO = [...o];
  const restoD = [...d];
  for (let i = 0, j = 0; i < m && j < n; ) {
    const q = Math.min(restoO[i], restoD[j]);
    x[i][j] = q;
    base.add(clave(i, j));
    restoO[i] = redondear(restoO[i] - q);
    restoD[j] = redondear(restoD[j] - q);
    anotar(`Esquina noroeste: se envían ${redondear(q)} en la celda (${i + 1}, ${j + 1}).`, { actual: [i, j] });
    // Si se agotan las dos a la vez se avanza solo una: así la base siempre tiene m + n − 1 celdas.
    if (restoO[i] === 0 && i < m - 1) i++;
    else j++;
  }
  const inicial = costo();
  anotar(`Solución inicial con ${maximizar ? 'ganancia' : 'costo'} ${inicial}.`);

  for (let vuelta = 0; ; vuelta++) {
    if (vuelta > 5000) throw new Error('El cálculo no terminó. Revisa los datos de la tabla.');
    const { u, v } = potenciales(c, base, m, n);
    let entra = null;
    let mejor = -1e-9;
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) {
        if (base.has(clave(i, j))) continue;
        const delta = c[i][j] - u[i] - v[j];
        if (delta < mejor) {
          mejor = delta;
          entra = [i, j];
        }
        // Después de muchas vueltas se toma la primera celda que mejora (regla de Bland), que evita repetir soluciones.
        if (entra && vuelta > 200) break;
      }
      if (entra && vuelta > 200) break;
    }
    if (!entra) break;
    const ciclo = cicloEn(base, entra, m, n);
    const restan = ciclo.filter((_, k) => k % 2 === 1);
    const theta = Math.min(...restan.map(([i, j]) => x[i][j]));
    const sale = restan.filter(([i, j]) => x[i][j] === theta).sort((p, q) => clave(...p) - clave(...q))[0];
    ciclo.forEach(([i, j], k) => { x[i][j] = redondear(x[i][j] + (k % 2 ? -theta : theta)); });
    base.add(clave(...entra));
    base.delete(clave(...sale));
    anotar(
      `MODI: entra (${entra[0] + 1}, ${entra[1] + 1}), que mejora ${redondear(-mejor)} por unidad. Se mueven ${redondear(theta)} y el total queda en ${costo()}.`,
      { ciclo, actual: entra },
    );
  }
  const total = costo();
  anotar(`Ninguna celda mejora el resultado: ${maximizar ? 'ganancia máxima' : 'costo mínimo'} ${total}.`, { final: true });
  return { total, inicial, envios: x.map((f) => f.map(redondear)), relleno, pasos };
}

const suma = (l) => l.reduce((s, v) => s + v, 0);

function potenciales(c, base, m, n) {
  const u = Array(m).fill(null);
  const v = Array(n).fill(null);
  u[0] = 0;
  const pendientes = new Set(base);
  while (pendientes.size) {
    let avance = false;
    for (const k of pendientes) {
      const i = Math.floor(k / n);
      const j = k % n;
      if (u[i] === null && v[j] === null) continue;
      if (u[i] === null) u[i] = c[i][j] - v[j];
      else v[j] = c[i][j] - u[i];
      pendientes.delete(k);
      avance = true;
    }
    if (!avance) throw new Error('La solución inicial quedó incompleta.');
  }
  return { u, v };
}

// La base es un árbol entre filas y columnas: el ciclo es el único camino que une la fila y la columna que entran.
function cicloEn(base, [fi, co], m, n) {
  const celdas = [...base].map((k) => [Math.floor(k / n), k % n]);
  const buscar = (nodo, visitados) => {
    if (nodo === m + co) return [];
    for (const [i, j] of celdas) {
      const otro = nodo === i ? m + j : nodo === m + j ? i : null;
      if (otro === null || visitados.has(otro)) continue;
      const resto = buscar(otro, new Set([...visitados, otro]));
      if (resto) return [[i, j], ...resto];
    }
    return null;
  };
  return [[fi, co], ...buscar(fi, new Set([fi]))];
}
