// Cada método es un generador: entrega un paso cada vez que compara o mueve algo.
const METODOS = {
  *seleccion(a) {
    for (let i = 0; i < a.length - 1; i++) {
      let min = i;
      for (let j = i + 1; j < a.length; j++) {
        yield { mira: [min, j], listos: i, tipo: 'compara' };
        if (a[j] < a[min]) min = j;
      }
      if (min !== i) {
        [a[i], a[min]] = [a[min], a[i]];
        yield { mira: [i, min], listos: i + 1, tipo: 'mueve' };
      }
    }
  },
  *insercion(a) {
    for (let i = 1; i < a.length; i++) {
      for (let j = i; j > 0; j--) {
        yield { mira: [j - 1, j], tipo: 'compara' };
        if (a[j - 1] <= a[j]) break;
        [a[j - 1], a[j]] = [a[j], a[j - 1]];
        yield { mira: [j - 1, j], tipo: 'mueve' };
      }
    }
  },
  *shell(a) {
    for (let k = Math.floor(a.length / 2); k >= 1; k = Math.floor(k / 2)) {
      for (let i = k; i < a.length; i++) {
        for (let j = i; j >= k; j -= k) {
          yield { mira: [j - k, j], tipo: 'compara' };
          if (a[j - k] <= a[j]) break;
          [a[j - k], a[j]] = [a[j], a[j - k]];
          yield { mira: [j - k, j], tipo: 'mueve' };
        }
      }
    }
  },
  *merge(a) {
    for (let mitad = 1; mitad < a.length; mitad *= 2) {
      for (let ini = 0; ini + mitad < a.length; ini += mitad * 2) {
        const izq = a.slice(ini, ini + mitad);
        const der = a.slice(ini + mitad, ini + mitad * 2);
        let [i, j, k] = [0, 0, ini];
        while (i < izq.length || j < der.length) {
          if (i < izq.length && j < der.length) yield { mira: [ini + i, ini + mitad + j], tipo: 'compara' };
          a[k] = j >= der.length || (i < izq.length && izq[i] <= der[j]) ? izq[i++] : der[j++];
          yield { mira: [k++], tipo: 'mueve' };
        }
      }
    }
  },
};

export const NOMBRES = { seleccion: 'Selección', insercion: 'Inserción', shell: 'Shell', merge: 'Mezcla (merge)' };

export function ordenar(lista, metodo) {
  if (!lista.length) throw new Error('Escribe al menos un número.');
  if (lista.some((v) => !Number.isFinite(v))) throw new Error('La lista solo puede tener números.');
  const a = [...lista];
  const cuenta = { compara: 0, mueve: 0 };
  const pasos = [{ texto: 'Lista inicial.', valores: [...a], mira: [], listos: 0 }];
  for (const p of METODOS[metodo](a)) {
    cuenta[p.tipo]++;
    pasos.push({
      texto: `${p.tipo === 'compara' ? 'Compara' : 'Mueve'}: ${cuenta.compara} comparaciones y ${cuenta.mueve} movimientos.`,
      valores: [...a], mira: p.mira, tipo: p.tipo, listos: p.listos ?? 0,
    });
  }
  pasos.push({ texto: `Lista ordenada con ${cuenta.compara} comparaciones y ${cuenta.mueve} movimientos.`, valores: [...a], mira: [], listos: a.length });
  return { lista: a, ...cuenta, pasos };
}
