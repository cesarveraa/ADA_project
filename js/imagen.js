// Guarda texto en el bit menos significativo de rojo, verde y azul: el ojo no lo nota y el PNG se puede volver a abrir.
const MARCA = 'NODO';

export function esconder(pixeles, texto) {
  const cuerpo = new TextEncoder().encode(texto);
  const cabeza = new Uint8Array(8);
  cabeza.set(new TextEncoder().encode(MARCA));
  new DataView(cabeza.buffer).setUint32(4, cuerpo.length);
  const bytes = new Uint8Array([...cabeza, ...cuerpo]);
  if (bytes.length * 8 > (pixeles.length / 4) * 3) throw new Error('El grafo es demasiado grande para guardarlo en esta imagen.');
  for (let b = 0; b < bytes.length * 8; b++) {
    const bit = (bytes[b >> 3] >> (7 - (b & 7))) & 1;
    const p = Math.floor(b / 3) * 4 + (b % 3);
    pixeles[p] = (pixeles[p] & 0xfe) | bit;
  }
}

export function revelar(pixeles) {
  const maximo = Math.floor(((pixeles.length / 4) * 3) / 8);
  const leer = (desde, cuantos) => {
    const salida = new Uint8Array(cuantos);
    for (let b = 0; b < cuantos * 8; b++) {
      const k = desde * 8 + b;
      salida[b >> 3] = (salida[b >> 3] << 1) | (pixeles[Math.floor(k / 3) * 4 + (k % 3)] & 1);
    }
    return salida;
  };
  if (maximo < 8 || new TextDecoder().decode(leer(0, 4)) !== MARCA) return null;
  const largo = new DataView(leer(4, 4).buffer).getUint32(0);
  return largo > maximo - 8 ? null : new TextDecoder().decode(leer(8, largo));
}
