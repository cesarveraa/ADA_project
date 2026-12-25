// Inspirado en la red de teleféricos de La Paz y El Alto. Los tiempos son inventados.
const teleferico = {
  nodos: [
    ['16 de Julio', 150, 110], ['Cementerio', 330, 95], ['Estación Central', 500, 120], ['Villarroel', 740, 85],
    ['Faro Murillo', 130, 320], ['San José', 400, 250], ['Prado', 590, 235], ['San Jorge', 700, 310],
    ['Mirador', 230, 500], ['Sopocachi', 500, 440], ['Libertador', 690, 470], ['Irpavi', 890, 540],
  ],
  aristas: [
    ['16 de Julio', 'Cementerio', 6], ['Cementerio', 'Estación Central', 5], ['Estación Central', 'Villarroel', 11],
    ['Villarroel', 'San Jorge', 12], ['Prado', 'San Jorge', 7], ['San Jorge', 'Libertador', 5],
    ['16 de Julio', 'Faro Murillo', 7], ['Faro Murillo', 'San José', 13], ['Faro Murillo', 'Mirador', 6],
    ['Mirador', 'Sopocachi', 10], ['Sopocachi', 'Libertador', 5], ['Libertador', 'Irpavi', 16],
  ],
  dirigida: false,
  origen: '16 de Julio',
  destino: 'Irpavi',
};

const barrios = {
  nodos: [['A', 170, 160], ['B', 420, 90], ['C', 700, 120], ['D', 870, 300], ['E', 660, 470], ['F', 380, 510], ['G', 160, 400], ['H', 480, 290]],
  aristas: [
    ['A', 'B', 4], ['A', 'G', 8], ['B', 'G', 11], ['B', 'C', 8], ['C', 'H', 2], ['C', 'D', 7], ['C', 'E', 4],
    ['D', 'E', 9], ['E', 'F', 10], ['F', 'G', 1], ['F', 'H', 6], ['G', 'H', 7],
  ],
  dirigida: false,
};

const obra = {
  nodos: [['Inicio', 110, 300], ['Planos', 300, 300], ['Compras', 480, 130], ['Terreno', 480, 470], ['Obra', 700, 300], ['Entrega', 890, 300]],
  aristas: [
    ['Inicio', 'Planos', 3], ['Planos', 'Compras', 4], ['Planos', 'Terreno', 2], ['Compras', 'Obra', 5],
    ['Terreno', 'Obra', 4], ['Planos', 'Obra', 6], ['Obra', 'Entrega', 2],
  ],
  dirigida: true,
};

const puntos = {
  nodos: [['A', 180, 130], ['B', 620, 80], ['C', 880, 290], ['D', 700, 530], ['E', 240, 480]],
  aristas: [['A', 'B', 1], ['B', 'C', 1], ['C', 'D', 1], ['D', 'E', 1], ['E', 'A', 1]],
  dirigida: false,
};

export const EJEMPLOS = { dibujar: teleferico, dijkstra: teleferico, kruskal: barrios, johnson: obra, centroide: puntos };

export const TABLAS = {
  asignacion: () => ({
    filas: ['Ana', 'Beto', 'Carla', 'Diego'],
    columnas: ['Diseño', 'Servidor', 'Pruebas', 'Manual'],
    costos: [[8, 4, 7, 9], [6, 3, 5, 8], [9, 4, 6, 7], [7, 5, 8, 6]],
  }),
  transporte: () => ({
    filas: ['Planta 1', 'Planta 2', 'Planta 3'],
    columnas: ['La Paz', 'Oruro', 'Cochabamba', 'Santa Cruz'],
    costos: [[3, 1, 7, 4], [2, 6, 5, 9], [8, 3, 3, 2]],
    oferta: [300, 400, 500],
    demanda: [250, 350, 400, 200],
  }),
};
