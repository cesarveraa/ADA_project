// Modelo del grafo. No depende del navegador, así las pruebas corren en Node.

export class Grafo {
  constructor(nodos = [], aristas = []) {
    this.nodos = nodos;
    this.aristas = aristas;
    this.siguiente = 1 + Math.max(0, ...[...nodos, ...aristas].map((x) => Number(x.id.slice(1)) || 0));
  }

  nuevoId(letra) {
    return letra + this.siguiente++;
  }

  nodo(id) {
    return this.nodos.find((n) => n.id === id);
  }

  porNombre(nombre) {
    return this.nodos.find((n) => n.nombre === nombre);
  }

  arista(id) {
    return this.aristas.find((a) => a.id === id);
  }

  nombreLibre() {
    let i = 1;
    while (this.porNombre(String(i))) i++;
    return String(i);
  }

  agregarNodo(nombre, x, y) {
    if (this.porNombre(nombre)) throw new Error(`Ya existe un nodo llamado "${nombre}".`);
    const nodo = { id: this.nuevoId('n'), nombre, x, y };
    this.nodos.push(nodo);
    return nodo;
  }

  agregarArista(de, a, peso = 1, dirigida = true) {
    const arista = { id: this.nuevoId('a'), de, a, peso, dirigida };
    this.aristas.push(arista);
    return arista;
  }

  borrar(id) {
    this.nodos = this.nodos.filter((n) => n.id !== id);
    this.aristas = this.aristas.filter((a) => a.id !== id && a.de !== id && a.a !== id);
  }

  // Una arista no dirigida se recorre en los dos sentidos.
  vecinos(id) {
    const salida = [];
    for (const arista of this.aristas) {
      if (arista.de === id) salida.push({ nodo: arista.a, arista });
      else if (!arista.dirigida && arista.a === id) salida.push({ nodo: arista.de, arista });
    }
    return salida;
  }

  matriz() {
    const pos = new Map(this.nodos.map((n, i) => [n.id, i]));
    const m = this.nodos.map(() => this.nodos.map(() => 0));
    for (const { de, a, peso, dirigida } of this.aristas) {
      m[pos.get(de)][pos.get(a)] += peso;
      if (!dirigida && de !== a) m[pos.get(a)][pos.get(de)] += peso;
    }
    return m;
  }

  aTexto() {
    const conectados = new Set(this.aristas.flatMap((a) => [a.de, a.a]));
    const sueltos = this.nodos.filter((n) => !conectados.has(n.id)).map((n) => n.nombre);
    const lineas = this.aristas.map(
      (a) => `${this.nodo(a.de).nombre} ${a.dirigida ? '->' : '--'} ${this.nodo(a.a).nombre} : ${a.peso}`,
    );
    return [...sueltos, ...lineas].join('\n');
  }

  aJSON() {
    return { nodos: this.nodos, aristas: this.aristas };
  }

  // Valida todo lo que viene de un archivo antes de aceptarlo.
  static desdeJSON(datos) {
    if (!Array.isArray(datos?.nodos) || !Array.isArray(datos?.aristas)) throw new Error('El archivo no contiene un grafo.');
    const nuevo = new Grafo();
    const ids = new Map();
    for (const n of datos.nodos) {
      const x = Number(n.x);
      const y = Number(n.y);
      if (!Number.isFinite(x) || !Number.isFinite(y)) throw new Error('Hay un nodo sin posición.');
      ids.set(n.id, nuevo.agregarNodo(String(n.nombre), x, y).id);
    }
    for (const a of datos.aristas) {
      const peso = Number(a.peso);
      if (!ids.has(a.de) || !ids.has(a.a) || !Number.isFinite(peso)) throw new Error('Hay una arista incompleta.');
      nuevo.agregarArista(ids.get(a.de), ids.get(a.a), peso, Boolean(a.dirigida));
    }
    return nuevo;
  }
}

// Formato: "A" es un nodo suelto, "A -> B : 5" una arista dirigida y "A -- B : 5" una no dirigida.
// También acepta el formato de la primera versión: "A B 5".
export function grafoDesdeTexto(texto, anterior = null, ancho = 1000, alto = 620) {
  const aristas = [];
  const nombres = [];
  const anotar = (n) => nombres.includes(n) || nombres.push(n);
  texto.split('\n').forEach((linea, i) => {
    const l = linea.trim();
    if (!l) return;
    const conFlecha = l.match(/^(.+?)\s*(->|--)\s*(.+?)(?:\s*:\s*(-?\d+(?:[.,]\d+)?))?$/);
    const simple = l.match(/^(\S+)\s+(\S+)(?:\s+(-?\d+(?:[.,]\d+)?))?$/);
    if (conFlecha || simple) {
      const [de, tipo, a, peso] = conFlecha ? conFlecha.slice(1) : [simple[1], '->', simple[2], simple[3]];
      if (/:|->|--/.test(a)) throw new Error(`No se entiende la línea ${i + 1}: "${l}".`);
      anotar(de);
      anotar(a);
      aristas.push([de, a, peso === undefined ? 1 : Number(peso.replace(',', '.')), tipo === '->']);
    } else if (/:|->|--/.test(l)) throw new Error(`No se entiende la línea ${i + 1}: "${l}".`);
    else anotar(l);
  });
  const g = new Grafo();
  nombres.forEach((nombre, i) => {
    const previo = anterior?.porNombre(nombre);
    const angulo = (2 * Math.PI * i) / nombres.length - Math.PI / 2;
    g.agregarNodo(
      nombre,
      previo?.x ?? Math.round(ancho / 2 + Math.cos(angulo) * ancho * 0.36),
      previo?.y ?? Math.round(alto / 2 + Math.sin(angulo) * alto * 0.36),
    );
  });
  for (const [de, a, peso, dirigida] of aristas) g.agregarArista(g.porNombre(de).id, g.porNombre(a).id, peso, dirigida);
  return g;
}

// Orden topológico, o null si hay un ciclo.
export function ordenTopologico(grafo) {
  const grado = new Map(grafo.nodos.map((n) => [n.id, 0]));
  for (const a of grafo.aristas) grado.set(a.a, grado.get(a.a) + 1);
  const cola = grafo.nodos.filter((n) => grado.get(n.id) === 0).map((n) => n.id);
  const orden = [];
  while (cola.length) {
    const id = cola.shift();
    orden.push(id);
    for (const a of grafo.aristas) {
      if (a.de !== id) continue;
      grado.set(a.a, grado.get(a.a) - 1);
      if (grado.get(a.a) === 0) cola.push(a.a);
    }
  }
  return orden.length === grafo.nodos.length ? orden : null;
}
