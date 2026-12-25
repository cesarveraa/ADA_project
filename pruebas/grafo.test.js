import test from 'node:test';
import assert from 'node:assert/strict';
import { Grafo, grafoDesdeTexto } from '../js/grafo.js';
import { esconder, revelar } from '../js/imagen.js';

test('el texto se convierte en grafo y vuelve a ser el mismo texto', () => {
  const texto = 'Suelto\nPlaza Villarroel -> San José : 4.5\nA -- B : 2';
  assert.equal(grafoDesdeTexto(texto).aTexto(), texto);
});

test('acepta el formato de la primera versión', () => {
  const g = grafoDesdeTexto('1\n2\n3\n1 2 7\n1 3');
  assert.equal(g.nodos.length, 3);
  assert.deepEqual(g.aristas.map((a) => [a.peso, a.dirigida]), [[7, true], [1, true]]);
});

test('conserva la posición de los nodos que ya existían', () => {
  const antes = new Grafo();
  antes.agregarNodo('A', 12, 34);
  const g = grafoDesdeTexto('A -> B : 1', antes);
  assert.deepEqual([g.porNombre('A').x, g.porNombre('A').y], [12, 34]);
});

test('avisa en qué línea está el error', () => {
  assert.throws(() => grafoDesdeTexto('A -> B : 1\nA -> C : mucho'), /línea 2/);
});

test('la matriz cuenta los dos sentidos solo si la arista no es dirigida', () => {
  assert.deepEqual(grafoDesdeTexto('A -> B : 3\nB -- C : 2').matriz(), [[0, 3, 0], [0, 0, 2], [0, 2, 0]]);
});

test('borrar un nodo borra sus aristas', () => {
  const g = grafoDesdeTexto('A -> B : 1\nB -> C : 1');
  g.borrar(g.porNombre('B').id);
  assert.deepEqual([g.nodos.length, g.aristas.length], [2, 0]);
});

test('no acepta nodos repetidos ni archivos incompletos', () => {
  const g = grafoDesdeTexto('A');
  assert.throws(() => g.agregarNodo('A', 0, 0), /Ya existe/);
  assert.throws(() => Grafo.desdeJSON({ nodos: [] }), /no contiene/);
  assert.throws(() => Grafo.desdeJSON({ nodos: [], aristas: [{ de: 'x', a: 'y', peso: 1 }] }), /incompleta/);
});

test('el grafo viaja dentro de los píxeles de la imagen', () => {
  const pixeles = new Uint8ClampedArray(200 * 100 * 4).fill(255);
  const texto = JSON.stringify({ nombre: 'Señalización ñ → ∞' });
  esconder(pixeles, texto);
  assert.equal(revelar(pixeles), texto);
  assert.ok(pixeles.every((v) => v >= 254));
});

test('una imagen cualquiera no se confunde con un grafo', () => {
  assert.equal(revelar(new Uint8ClampedArray(400).fill(255)), null);
  assert.throws(() => esconder(new Uint8ClampedArray(40), 'demasiado texto'), /grande/);
});
