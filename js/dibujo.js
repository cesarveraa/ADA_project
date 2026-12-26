// Geometría compartida por el editor (SVG) y la imagen que se descarga (canvas).
export const ANCHO = 1000;
export const ALTO = 620;
export const RADIO = 13;

export const COLORES = {
  tinta: '#17142e', arista: '#9a9fb8', papel: '#ffffff', visto: '#7c2cf0', actual: '#7c2cf0', resultado: '#00a862', descartado: '#c3c7d8',
};

export function trazo(grafo, arista) {
  const p = grafo.nodo(arista.de);
  const q = grafo.nodo(arista.a);
  if (p === q) {
    const y = p.y - RADIO;
    return {
      d: `M ${p.x - 8} ${y + 3} C ${p.x - 48} ${y - 52}, ${p.x + 48} ${y - 52}, ${p.x + 8} ${y + 3}`,
      medio: { x: p.x, y: y - 39 }, punta: { x: p.x + 8, y: y + 3, angulo: 105 },
    };
  }
  // Las aristas que comparten los mismos dos nodos se curvan para no taparse.
  const hermanas = grafo.aristas.filter((a) => (a.de === arista.de && a.a === arista.a) || (a.de === arista.a && a.a === arista.de));
  const largo = Math.hypot(q.x - p.x, q.y - p.y) || 1;
  const ux = (q.x - p.x) / largo;
  const uy = (q.y - p.y) / largo;
  const sentido = arista.de < arista.a ? 1 : -1;
  const curva = (hermanas.indexOf(arista) - (hermanas.length - 1) / 2) * 52 * sentido;
  const c = { x: (p.x + q.x) / 2 - uy * curva, y: (p.y + q.y) / 2 + ux * curva };
  const haciaC = Math.hypot(c.x - q.x, c.y - q.y) || 1;
  const vx = (q.x - c.x) / haciaC;
  const vy = (q.y - c.y) / haciaC;
  const corte = RADIO + 3;
  const fin = { x: q.x - vx * corte, y: q.y - vy * corte };
  return {
    d: `M ${p.x} ${p.y} Q ${c.x} ${c.y} ${fin.x} ${fin.y}`,
    medio: { x: (p.x + 2 * c.x + q.x) / 4, y: (p.y + 2 * c.y + q.y) / 4 },
    punta: { x: fin.x, y: fin.y, angulo: (Math.atan2(vy, vx) * 180) / Math.PI },
  };
}

export const PUNTA = 'M 0 0 L -15 -7 L -15 7 Z';

export function pintarEnCanvas(ctx, grafo, paso = {}) {
  ctx.fillStyle = COLORES.papel;
  ctx.fillRect(0, 0, ANCHO, ALTO);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  const texto = (t, x, y, fuente, color) => {
    ctx.font = `${fuente} Geologica, sans-serif`;
    ctx.lineWidth = 6;
    ctx.strokeStyle = COLORES.papel;
    ctx.strokeText(t, x, y);
    ctx.fillStyle = color;
    ctx.fillText(t, x, y);
  };
  const trazos = grafo.aristas.map((a) => [a, trazo(grafo, a), COLORES[paso.aristas?.[a.id]] ?? COLORES.arista]);
  for (const [a, t, color] of trazos) {
    ctx.strokeStyle = color;
    ctx.lineWidth = paso.aristas?.[a.id] === 'resultado' ? 9 : 5;
    ctx.stroke(new Path2D(t.d));
    if (a.dirigida) {
      ctx.save();
      ctx.translate(t.punta.x, t.punta.y);
      ctx.rotate((t.punta.angulo * Math.PI) / 180);
      ctx.fillStyle = color;
      ctx.fill(new Path2D(PUNTA));
      ctx.restore();
    }
  }
  for (const [a, t] of trazos) {
    texto(String(a.peso), t.medio.x, t.medio.y, '700 17px', COLORES.tinta);
    if (paso.notas?.[a.id]) texto(paso.notas[a.id], t.medio.x, t.medio.y + 21, '700 15px', COLORES.tinta);
  }
  for (const n of grafo.nodos) {
    const estado = paso.nodos?.[n.id];
    ctx.beginPath();
    ctx.arc(n.x, n.y, RADIO, 0, Math.PI * 2);
    ctx.fillStyle = estado === 'actual' ? COLORES.actual : COLORES.papel;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = COLORES[estado] && estado !== 'actual' ? COLORES[estado] : COLORES.tinta;
    ctx.stroke();
    texto(n.nombre, n.x, n.y + 32, '700 17px', COLORES.tinta);
    if (paso.etiquetas?.[n.id] !== undefined) texto(paso.etiquetas[n.id], n.x, n.y - 29, '800 17px', COLORES.visto);
  }
}
