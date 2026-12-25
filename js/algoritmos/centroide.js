// Une los puntos medios de cada lado, una y otra vez: el polígono se encoge hasta el centro de gravedad.
export function centroide(puntos, tolerancia = 0.5) {
  if (puntos.length < 2) throw new Error('Hacen falta al menos dos nodos.');
  const centro = { x: media(puntos.map((p) => p.x)), y: media(puntos.map((p) => p.y)) };
  let actual = puntos.map(({ x, y }) => ({ x, y }));
  const poligonos = [actual];
  while (actual.some((p) => Math.hypot(p.x - centro.x, p.y - centro.y) > tolerancia) && poligonos.length < 400) {
    actual = actual.map((p, i) => {
      const q = actual[(i + 1) % actual.length];
      return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
    });
    poligonos.push(actual);
  }
  const pasos = poligonos.map((_, i) => ({
    texto: i ? `Iteración ${i}: se unen los puntos medios del polígono anterior.` : 'Polígono inicial, con los nodos en el orden en que se crearon.',
    poligonos: poligonos.slice(0, i + 1),
  }));
  pasos.push({
    texto: `Centro de gravedad: (${centro.x.toFixed(2)}, ${centro.y.toFixed(2)}).`,
    poligonos,
    centro,
  });
  return { centro, iteraciones: poligonos.length - 1, pasos };
}

const media = (l) => l.reduce((s, v) => s + v, 0) / l.length;
