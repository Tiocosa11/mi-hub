export type CategoriaArticulo = 'despensa' | 'limpieza' | 'oficina' | 'herramientas' | 'otros';

// Las opciones del <select>, con el texto que se ve
export const CATEGORIAS_ARTICULO: { id: CategoriaArticulo; nombre: string } [] = [
    { id: 'despensa', nombre: 'Despensa' },
    { id: 'limpieza', nombre: 'Limpieza' },
    { id: 'oficina', nombre: 'Oficina' },
    { id: 'herramientas', nombre: 'Herramientas' },
    { id: 'otros', nombre: 'Otros' },
];

// Para mostrar el nombre bonito: NOMBRE_CATEGORIA['despensa'] -> 'Despensa'
export const NOMBRE_CATEGORIA: Record<CategoriaArticulo, string> = {
    despensa: 'Despensa',
    limpieza: 'Limpieza',
    oficina: 'Oficina',
    herramientas: 'Herramientas',
    otros: 'Otros',
};

export interface Articulo {
    id: string;
    nombre: string;
    categoria: CategoriaArticulo;
    cantidad: number;
    minimo: number; // si cantidad llega a esto, "se está acabando"
    ubicacion: string; // dónde lo guardas: 'Alacena', 'Cochera'…
    actualizado: string; // 'YYYY-MM-DD'
}

// Lo que llena el usuario: todo menos ID y actualizado (esos los pone el store)
export type NuevoArticulo = Omit<Articulo, 'id' | 'actualizado'>;