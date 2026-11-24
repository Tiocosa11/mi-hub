export type Categoria = 'comida' | 'transporte' | 'casa' | 'servicios' | 'salud' | 'diversion' | 'otros';

// Las opciones del <select>, con el texto que se ve
export const CATEGORIAS: { id: Categoria; nombre: string}[] = [
  { id: 'comida', nombre: 'Alimentos' },
  { id: 'transporte', nombre: 'Transporte' },
  { id: 'casa', nombre: 'Casa' },
  { id: 'servicios', nombre: 'Servicios' },
  { id: 'salud', nombre: 'Salud' },
  { id: 'diversion', nombre: 'Diversión' },
  { id: 'otros', nombre: 'Otros' },
];

export interface Gasto {
    id: string;
    concepto: string;
    monto: number;
    categoria: Categoria;
    fecha: string,// formato 'YYYY-MM-DD'
}

// lo que llena el usuario: todo menos el id
export type NuevoGasto = Omit<Gasto, 'id'>;