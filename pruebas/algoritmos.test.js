import test from 'node:test';
import assert from 'node:assert/strict';
import { Grafo, grafoDesdeTexto } from '../js/grafo.js';
import { dijkstra } from '../js/algoritmos/dijkstra.js';
import { kruskal } from '../js/algoritmos/kruskal.js';
import { johnson } from '../js/algoritmos/johnson.js';
import { asignacion } from '../js/algoritmos/asignacion.js';
import { transporte } from '../js/algoritmos/transporte.js';
import { centroide } from '../js/algoritmos/centroide.js';
import { ordenar, NOMBRES } from '../js/algoritmos/orden.js';

// Generador con semilla: si algo falla, falla siempre con los mismos datos.
function azar(semilla) {
  return () => {
    semilla = (semilla * 1664525 + 1013904223) % 4294967296;
    return semilla / 4294967296;
  };
}
const id = (g, nombre) => g.porNombre(nombre).id;
const nombres = (g, ids) => ids.map((x) => g.nodo(x).nombre);

function grafoAlAzar(r, { n = 6, aciclico = false, prob = 0.45 } = {}) {
  const g = new Grafo();
  for (let i = 0; i < n; i++) g.agregarNodo(String(i), 0, 0);
  for (let i = 0; i < n; i++) {
    for (let j = aciclico ? i + 1 : 0; j < n; j++) {
      if (i !== j && r() < prob) g.agregarArista(g.nodos[i].id, g.nodos[j].id, 1 + Math.floor(r() * 20), aciclico || r() < 0.6);
    }
  }
  return g;
}

function todasLasRutas(g, origen, destino) {
  const totales = [];
  const ir = (nodo, total, vistos) => {
    if (nodo === destino) return void totales.push(total);
    for (const v of g.vecinos(nodo)) if (!vistos.has(v.nodo)) ir(v.nodo, total + v.arista.peso, new Set([...vistos, v.nodo]));
  };
  ir(origen, 0, new Set([origen]));
  return totales;
}

test('Dijkstra encuentra la misma ruta mínima que probar todos los caminos', () => {
  const r = azar(1);
  for (let t = 0; t < 200; t++) {
    const g = grafoAlAzar(r);
    const [a, b] = [g.nodos[0].id, g.nodos[5].id];
    const rutas = todasLasRutas(g, a, b);
    assert.equal(dijkstra(g, a, b).total, rutas.length ? Math.min(...rutas) : null);
  }
});

test('maximizar encuentra la ruta más larga en grafos sin ciclos', () => {
  const r = azar(2);
  for (let t = 0; t < 200; t++) {
    const g = grafoAlAzar(r, { aciclico: true });
    const [a, b] = [g.nodos[0].id, g.nodos[5].id];
    const rutas = todasLasRutas(g, a, b);
    assert.equal(dijkstra(g, a, b, { maximizar: true }).total, rutas.length ? Math.max(...rutas) : null);
  }
});

test('Dijkstra rechaza pesos negativos y maximizar rechaza ciclos', () => {
  const negativo = grafoDesdeTexto('A -> B : -1');
  assert.throws(() => dijkstra(negativo, id(negativo, 'A'), id(negativo, 'B')), /negativos/);
  const ciclo = grafoDesdeTexto('A -> B : 1\nB -> A : 1');
  assert.throws(() => dijkstra(ciclo, id(ciclo, 'A'), id(ciclo, 'B'), { maximizar: true }), /ciclos/);
});

test('Kruskal coincide con el mejor árbol entre todas las combinaciones', () => {
  const r = azar(3);
  for (let t = 0; t < 60; t++) {
    const g = grafoAlAzar(r, { n: 5, prob: 0.3 });
    const partes = (aristas) => {
      const grupo = new Map(g.nodos.map((n) => [n.id, n.id]));
      for (const a of aristas) {
        const [x, y] = [grupo.get(a.de), grupo.get(a.a)];
        if (x === y) return null;
        for (const [k, v] of grupo) if (v === x) grupo.set(k, y);
      }
      return new Set(grupo.values()).size;
    };
    let mejor = { partes: Infinity };
    for (let bits = 0; bits < 2 ** g.aristas.length; bits++) {
      const sub = g.aristas.filter((_, i) => bits & (1 << i));
      if (sub.length > 4) continue;
      const p = partes(sub);
      if (p === null) continue;
      const total = sub.reduce((s, a) => s + a.peso, 0);
      if (p < mejor.partes) mejor = { partes: p, min: total, max: total };
      else if (p === mejor.partes) mejor = { partes: p, min: Math.min(mejor.min, total), max: Math.max(mejor.max, total) };
    }
    const minimo = kruskal(g);
    assert.equal(minimo.total, mejor.min);
    assert.equal(minimo.conexo, mejor.partes === 1);
    assert.equal(kruskal(g, { maximizar: true }).total, mejor.max);
  }
});

test('la ruta crítica da la duración, los tiempos y las holguras', () => {
  const g = grafoDesdeTexto('1 -> 2 : 3\n1 -> 3 : 2\n2 -> 4 : 4\n3 -> 4 : 1\n4 -> 5 : 2');
  const s = johnson(g);
  assert.equal(s.total, 9);
  assert.deepEqual(s.holguras.map((h) => h.holgura), [0, 4, 0, 4, 0]);
  assert.equal(s.tardio.get(id(g, '3')), 6);
});

test('la duración de la ruta crítica es la del camino más largo', () => {
  const r = azar(4);
  for (let t = 0; t < 100; t++) {
    const g = grafoAlAzar(r, { aciclico: true });
    if (!g.aristas.length) continue;
    const rutas = g.nodos.flatMap((a) => g.nodos.flatMap((b) => todasLasRutas(g, a.id, b.id)));
    const s = johnson(g);
    assert.equal(s.total, Math.max(...rutas));
    assert.ok(s.holguras.every((h) => h.holgura >= 0));
    assert.ok(s.criticas.length > 0);
  }
});

test('la ruta crítica rechaza ciclos y aristas sin dirección', () => {
  assert.throws(() => johnson(grafoDesdeTexto('A -> B : 1\nB -> A : 1')), /ciclo/);
  assert.throws(() => johnson(grafoDesdeTexto('A -- B : 1')), /dirigidas/);
});

function mejorAsignacion(m, elegir) {
  const [f, c] = [m.length, m[0].length];
  const cuantas = Math.min(f, c);
  let mejor = null;
  const ir = (i, usadas, total) => {
    if (i === f) {
      if (usadas.size === cuantas) mejor = mejor === null ? total : elegir(mejor, total);
      return;
    }
    if (f > c) ir(i + 1, usadas, total);
    for (let j = 0; j < c; j++) if (!usadas.has(j) && m[i][j] !== null) ir(i + 1, new Set([...usadas, j]), total + m[i][j]);
  };
  ir(0, new Set(), 0);
  return mejor;
}

test('la asignación es óptima en tablas cuadradas, rectangulares y con celdas no permitidas', () => {
  const r = azar(5);
  for (let t = 0; t < 400; t++) {
    const [f, c] = [1 + Math.floor(r() * 5), 1 + Math.floor(r() * 5)];
    const m = Array.from({ length: f }, () => Array.from({ length: c }, () => (r() < 0.12 ? null : Math.floor(r() * 25))));
    for (const maximizar of [false, true]) {
      const esperado = mejorAsignacion(m, maximizar ? Math.max : Math.min);
      if (esperado === null) assert.throws(() => asignacion(m, { maximizar }));
      else assert.equal(asignacion(m, { maximizar }).total, esperado);
    }
  }
});

function mejorTransporte(c, o, d, elegir) {
  // Prueba todos los repartos enteros; solo sirve para tablas chicas.
  let mejor = null;
  const ir = (k, ro, rd, total) => {
    if (k === c.length * c[0].length) {
      if ((ro.every((v) => !v) || rd.every((v) => !v))) mejor = mejor === null ? total : elegir(mejor, total);
      return;
    }
    const [i, j] = [Math.floor(k / c[0].length), k % c[0].length];
    for (let q = 0; q <= Math.min(ro[i], rd[j]); q++) {
      ro[i] -= q; rd[j] -= q;
      ir(k + 1, ro, rd, total + q * c[i][j]);
      ro[i] += q; rd[j] += q;
    }
  };
  ir(0, [...o], [...d], 0);
  return mejor;
}

test('transporte llega al óptimo, con oferta y demanda iguales o distintas', () => {
  const r = azar(6);
  for (let t = 0; t < 250; t++) {
    const [f, c] = [1 + Math.floor(r() * 3), 1 + Math.floor(r() * 3)];
    const costos = Array.from({ length: f }, () => Array.from({ length: c }, () => Math.floor(r() * 12)));
    const o = costos.map(() => 1 + Math.floor(r() * 4));
    const d = costos[0].map(() => 1 + Math.floor(r() * 4));
    for (const maximizar of [false, true]) {
      const s = transporte(costos, o, d, { maximizar });
      assert.equal(s.total, mejorTransporte(costos, o, d, maximizar ? Math.max : Math.min));
      assert.ok(s.envios.flat().every((v) => v >= 0));
    }
  }
});

test('transporte termina en tablas grandes con muchos empates', () => {
  const r = azar(7);
  for (let t = 0; t < 30; t++) {
    const costos = Array.from({ length: 12 }, () => Array.from({ length: 12 }, () => Math.floor(r() * 4)));
    const iguales = Array(12).fill(10);
    // Con ofertas y demandas iguales, el transporte equivale a una asignación.
    assert.equal(transporte(costos, iguales, iguales).total, asignacion(costos).total * 10);
  }
});

test('el centroide es el promedio de los puntos y las iteraciones se acercan a él', () => {
  const s = centroide([{ x: 0, y: 0 }, { x: 90, y: 0 }, { x: 0, y: 90 }]);
  assert.deepEqual(s.centro, { x: 30, y: 30 });
  assert.ok(s.pasos.at(-1).poligonos.at(-1).every((p) => Math.hypot(p.x - 30, p.y - 30) <= 0.5));
  assert.throws(() => centroide([{ x: 0, y: 0 }]), /dos nodos/);
});

test('los cuatro métodos ordenan igual que el lenguaje y no tocan la lista original', () => {
  const r = azar(8);
  for (const metodo of Object.keys(NOMBRES)) {
    for (let t = 0; t < 60; t++) {
      const lista = Array.from({ length: 1 + Math.floor(r() * 25) }, () => Math.floor(r() * 40) - 10);
      const copia = [...lista];
      const s = ordenar(lista, metodo);
      assert.deepEqual(s.lista, [...copia].sort((a, b) => a - b), metodo);
      assert.deepEqual(lista, copia);
      assert.deepEqual(s.pasos.at(-1).valores, s.lista);
    }
  }
});

test('el último paso de Dijkstra marca la ruta', () => {
  const g = grafoDesdeTexto('A -> B : 1\nB -> C : 1\nA -> C : 5');
  const s = dijkstra(g, id(g, 'A'), id(g, 'C'));
  assert.deepEqual(nombres(g, s.ruta), ['A', 'B', 'C']);
  assert.equal(Object.values(s.pasos.at(-1).aristas).filter((v) => v === 'resultado').length, 2);
});
