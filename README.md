# Nodo.js

Editor de grafos que muestra, paso a paso, cómo funcionan los algoritmos vistos en la materia de Análisis y Diseño de Algoritmos. Funciona en el navegador, en computadora y en celular, sin instalar nada.

![Ruta más corta en Nodo.js](docs/dijkstra.png)

## Qué se puede hacer

| Módulo | Qué resuelve |
|---|---|
| **Dibujar** | Crear nodos, unirlos, ponerles peso y ver la matriz de adyacencia |
| **Dijkstra** | Ruta más corta; también la más larga, si el grafo no tiene ciclos |
| **Kruskal** | Árbol de expansión mínimo o máximo |
| **Johnson** | Ruta crítica de un proyecto: tiempos más temprano y más tardío, y holguras |
| **Asignación** | Método húngaro, para menor costo o mayor ganancia, con celdas no permitidas |
| **Transporte** | Esquina noroeste y MODI, aunque la oferta y la demanda no coincidan |
| **Centroide** | Centro de gravedad de los nodos, uniendo puntos medios |
| **Ordenar** | Selección, inserción, Shell y mezcla, con conteo de comparaciones y movimientos |

Cada resultado se puede reproducir, pausar y recorrer hacia adelante y hacia atrás.

El grafo se guarda en el navegador y se puede descargar como archivo o como imagen. **La imagen lleva el grafo adentro**, escondido en los píxeles: al abrirla en Nodo.js se puede seguir editando.

![Ruta crítica](docs/johnson.png)

## Cómo correrlo

No tiene dependencias ni necesita compilarse. Hace falta un servidor local porque usa módulos de JavaScript:

```bash
npm start     # abre http://localhost:8080 (usa Python 3)
npm test      # pruebas, con Node 22 o más nuevo
```

## Cómo está hecho

- **`js/algoritmos/`**: un archivo por algoritmo. Son funciones que reciben datos y devuelven el resultado con la lista de pasos; no saben nada de la pantalla.
- **`js/grafo.js`**: el modelo del grafo y su formato de texto.
- **`js/editor.js`** y **`js/dibujo.js`**: el lienzo en SVG y la imagen que se descarga.
- **`js/imagen.js`**: guarda y lee el grafo dentro de un PNG.
- **`js/app.js`**: une todo con la página.

Las pruebas comparan Dijkstra, Kruskal, la asignación y el transporte con el resultado de probar todas las combinaciones en cientos de casos chicos.

## Límites actuales

- Las tablas de asignación y transporte admiten hasta 12 filas y 12 columnas.
- La imagen con el grafo pierde los datos si otra aplicación la comprime, como suele pasar al enviarla por chat.
- Los tiempos del ejemplo de los teleféricos de La Paz son inventados.

## Historia

Nació en 2024 como proyecto de la materia, hecho en equipo. En 2026 se agregó un solo editor para todos los algoritmos, la ejecución paso a paso, la versión para celular y las pruebas automáticas. La versión de 2024 se conserva en el historial del repositorio.

## Equipo

Cesar Vera, Christian Mendoza, Ignacio Garcia y Manuel Delgadillo.

Las tipografías son [Overpass](https://github.com/RedHatOfficial/Overpass) y [Delius](https://fonts.google.com/specimen/Delius), con licencia SIL Open Font License.

## Contacto

Cesar Vera: [LinkedIn](https://www.linkedin.com/in/cesar-mateo-vera) o [cesar.vera.andrade@gmail.com](mailto:cesar.vera.andrade@gmail.com).
