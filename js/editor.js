import { ANCHO, ALTO, RADIO, PUNTA, trazo } from './dibujo.js';

const NS = 'http://www.w3.org/2000/svg';
const crear = (etiqueta, atributos = {}, texto) => {
  const e = document.createElementNS(NS, etiqueta);
  for (const [k, v] of Object.entries(atributos)) e.setAttribute(k, v);
  if (texto !== undefined) e.textContent = texto;
  return e;
};
const dentro = (v, max) => Math.round(Math.min(max - 45, Math.max(45, v)));

// Dibuja el grafo y traduce los gestos a cambios. Los avisa con `alCambiar` y `alSeleccionar`.
export class Editor {
  constructor(svg, { leerGrafo, antesDeCambiar, alCambiar, alSeleccionar, dirigida }) {
    Object.assign(this, { svg, leerGrafo, antesDeCambiar, alCambiar, alSeleccionar, dirigida });
    this.modo = 'mover';
    this.seleccion = null;
    this.inicio = null;
    this.paso = null;
    svg.setAttribute('viewBox', `0 0 ${ANCHO} ${ALTO}`);
    svg.addEventListener('pointerdown', (e) => this.bajar(e));
    svg.addEventListener('pointermove', (e) => this.mover(e));
    svg.addEventListener('pointerup', (e) => this.subir(e));
    svg.addEventListener('pointercancel', () => this.soltar());
    svg.addEventListener('keydown', (e) => this.tecla(e));
  }

  cambiarModo(modo) {
    this.modo = modo;
    this.inicio = null;
    this.svg.dataset.modo = modo;
    this.pintar();
  }

  seleccionar(id) {
    this.seleccion = id;
    this.pintar();
    this.alSeleccionar(id);
  }

  punto(e) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(this.svg.getScreenCTM().inverse());
    return { x: p.x, y: p.y };
  }

  // Con el dedo es difícil acertar: además del elemento tocado se busca el nodo más cercano.
  objetivo(e) {
    const p = this.punto(e);
    const cerca = this.leerGrafo().nodos
      .map((n) => [n.id, Math.hypot(n.x - p.x, n.y - p.y)])
      .filter(([, d]) => d < RADIO * 2)
      .sort((a, b) => a[1] - b[1])[0];
    return cerca?.[0] ?? e.target.closest?.('[data-id]')?.dataset.id ?? null;
  }

  bajar(e) {
    if (e.button) return;
    const g = this.leerGrafo();
    const id = this.objetivo(e);
    const p = this.punto(e);
    const esNodo = Boolean(id && g.nodo(id));
    if (this.modo === 'nodo' && !esNodo) {
      this.antesDeCambiar();
      const nodo = g.agregarNodo(g.nombreLibre(), dentro(p.x, ANCHO), dentro(p.y, ALTO));
      this.alCambiar();
      this.seleccionar(nodo.id);
    } else if (this.modo === 'borrar' && id) {
      this.antesDeCambiar();
      g.borrar(id);
      this.alCambiar();
      this.seleccionar(null);
    } else if (this.modo === 'enlazar') {
      if (!esNodo) {
        this.inicio = null;
        this.pintar();
      } else if (this.inicio) this.enlazar(this.inicio, id);
      else {
        this.inicio = id;
        this.origenArrastre = p;
        this.svg.setPointerCapture(e.pointerId);
        this.pintar();
      }
    } else {
      this.seleccionar(id);
      if (esNodo) {
        this.arrastre = { id, movido: false };
        this.svg.setPointerCapture(e.pointerId);
      }
    }
  }

  mover(e) {
    const p = this.punto(e);
    if (this.arrastre) {
      if (!this.arrastre.movido) this.antesDeCambiar();
      this.arrastre.movido = true;
      const nodo = this.leerGrafo().nodo(this.arrastre.id);
      nodo.x = dentro(p.x, ANCHO);
      nodo.y = dentro(p.y, ALTO);
      this.pintar();
    } else if (this.modo === 'enlazar' && this.inicio) {
      const n = this.leerGrafo().nodo(this.inicio);
      this.guia?.setAttribute('d', `M ${n.x} ${n.y} L ${p.x} ${p.y}`);
    }
  }

  subir(e) {
    if (this.arrastre?.movido) this.alCambiar();
    this.arrastre = null;
    if (this.modo !== 'enlazar' || !this.inicio || !this.origenArrastre) return;
    const p = this.punto(e);
    const arrastro = Math.hypot(p.x - this.origenArrastre.x, p.y - this.origenArrastre.y) > RADIO * 2;
    this.origenArrastre = null;
    if (!arrastro) return;
    const cerca = this.leerGrafo().nodos.find((n) => Math.hypot(n.x - p.x, n.y - p.y) < RADIO * 2);
    if (cerca) this.enlazar(this.inicio, cerca.id);
    else {
      this.inicio = null;
      this.pintar();
    }
  }

  soltar() {
    this.arrastre = null;
    this.inicio = null;
    this.origenArrastre = null;
    this.pintar();
  }

  enlazar(de, a) {
    this.inicio = null;
    this.origenArrastre = null;
    this.antesDeCambiar();
    const arista = this.leerGrafo().agregarArista(de, a, 1, this.dirigida());
    this.alCambiar();
    this.seleccionar(arista.id);
  }

  tecla(e) {
    const id = e.target.closest?.('[data-id]')?.dataset.id;
    if (!id) return;
    const g = this.leerGrafo();
    const nodo = g.nodo(id);
    const pasos = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] };
    if (e.key === 'Enter' || e.key === ' ') {
      if (this.modo === 'enlazar' && nodo) {
        if (this.inicio) this.enlazar(this.inicio, id);
        else {
          this.inicio = id;
          this.pintar();
        }
      } else this.seleccionar(id);
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      this.antesDeCambiar();
      g.borrar(id);
      this.alCambiar();
      this.seleccionar(null);
    } else if (nodo && pasos[e.key]) {
      this.antesDeCambiar();
      nodo.x = dentro(nodo.x + pasos[e.key][0], ANCHO);
      nodo.y = dentro(nodo.y + pasos[e.key][1], ALTO);
      this.alCambiar();
    } else return;
    e.preventDefault();
  }

  pintar() {
    const g = this.leerGrafo();
    const paso = this.paso ?? {};
    const enfocado = document.activeElement?.closest?.('#lienzo [data-id]')?.dataset.id;
    const capas = [crear('g'), crear('g'), crear('g')];

    paso.poligonos?.forEach((poligono, i, todos) => {
      capas[0].append(crear('polygon', {
        points: poligono.map((p) => `${p.x},${p.y}`).join(' '),
        class: 'poligono', style: `opacity:${i === todos.length - 1 ? 1 : 0.35}`,
      }));
    });
    for (const a of g.aristas) {
      const t = trazo(g, a);
      const [de, hacia] = [g.nodo(a.de).nombre, g.nodo(a.a).nombre];
      const grupo = crear('g', {
        class: `arista ${paso.aristas?.[a.id] ?? ''} ${this.seleccion === a.id ? 'elegida' : ''}`, 'data-id': a.id, tabindex: 0, role: 'button',
        'aria-label': `Arista de ${de} a ${hacia}, peso ${a.peso}${a.dirigida ? ', dirigida' : ''}`,
      });
      grupo.append(crear('path', { d: t.d, class: 'zona' }), crear('path', { d: t.d, class: 'linea' }));
      if (a.dirigida) grupo.append(crear('path', { d: PUNTA, class: 'punta', transform: `translate(${t.punta.x} ${t.punta.y}) rotate(${t.punta.angulo})` }));
      capas[0].append(grupo);
      const nota = paso.notas?.[a.id];
      capas[1].append(crear('text', { x: t.medio.x, y: t.medio.y, class: 'peso' }, String(a.peso)));
      if (nota) capas[1].append(crear('text', { x: t.medio.x, y: t.medio.y + 21, class: 'nota' }, nota));
    }
    if (this.inicio) {
      this.guia = crear('path', { class: 'guia' });
      capas[0].append(this.guia);
    }
    for (const n of g.nodos) {
      const grupo = crear('g', {
        class: `nodo ${paso.nodos?.[n.id] ?? ''} ${this.seleccion === n.id || this.inicio === n.id ? 'elegida' : ''}`,
        'data-id': n.id, tabindex: 0, role: 'button', 'aria-label': `Nodo ${n.nombre}`,
      });
      grupo.append(crear('circle', { cx: n.x, cy: n.y, r: RADIO + 9, class: 'halo' }), crear('circle', { cx: n.x, cy: n.y, r: RADIO, class: 'estacion' }));
      grupo.append(crear('text', { x: n.x, y: n.y + 33, class: 'nombre' }, n.nombre));
      const etiqueta = paso.etiquetas?.[n.id];
      if (etiqueta !== undefined) grupo.append(crear('text', { x: n.x, y: n.y - 27, class: 'etiqueta' }, etiqueta));
      capas[2].append(grupo);
    }
    if (paso.centro) capas[2].append(crear('circle', { cx: paso.centro.x, cy: paso.centro.y, r: 9, class: 'centro' }));
    this.svg.replaceChildren(...capas);
    if (enfocado) this.svg.querySelector(`[data-id="${enfocado}"]`)?.focus();
  }
}
