export interface Producto { id: string; nombre: string; precio: number; texto: string; fondo: string; forma: string }

/** Productos de ejemplo. `forma` es el dibujo, en un lienzo de 200 × 200; Pulpi se imprime encima. */
export const PRODUCTOS: Producto[] = [
  { id: 'polera', nombre: 'Polera de Pulpi', precio: 75, texto: 'Algodón, de la S a la XL.', fondo: '#ffd9b8', forma: 'M62 28 24 52l16 36 18-8v96h84V80l18 8 16-36-38-24c-8 16-68 16-76 0Z' },
  { id: 'taza', nombre: 'Taza de estudio', precio: 40, texto: 'Para las noches de informe.', fondo: '#d6efb0', forma: 'M36 40h108v14h12c34 0 34 74 0 74h-14c-6 24-18 36-30 36H68c-20 0-32-22-32-60Zm108 32v38h8c12 0 12-38 0-38Z' },
  { id: 'libreta', nombre: 'Libreta de observación', precio: 35, texto: 'Cien hojas, con margen para notas.', fondo: '#bfeadd', forma: 'M44 22h112a8 8 0 0 1 8 8v140a8 8 0 0 1-8 8H44Z' },
  { id: 'bolsa', nombre: 'Bolsa de tela', precio: 45, texto: 'Aguanta tres libros y un táper.', fondo: '#ffe59a', forma: 'M40 70h26c0-60 68-60 68 0h26l10 110H30Zm40 0h40c0-38-40-38-40 0Z' },
  { id: 'stickers', nombre: 'Stickers', precio: 15, texto: 'Ocho Pulpis, uno por brazo.', fondo: '#c8dff5', forma: 'M100 18a82 82 0 1 1 0 164 82 82 0 0 1 0-164Z' },
  { id: 'kit', nombre: 'Kit de sílabas', precio: 60, texto: 'Ochenta fichas de madera para jugar a leer.', fondo: '#f7c9bd', forma: 'M22 62 100 30l78 32v88l-78 30-78-30Z' },
];
