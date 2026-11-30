import { NombreCategoriaPipe } from './nombre-categoria-pipe';
import { Categoria } from './gasto';

describe('NombreCategoriaPipe', () => {
  // Este pipe no usa inject(): puede crear uno con new, sin TestBed
  const pipe = new NombreCategoriaPipe();

  it('traduce el id al nombre que se ve', () => {
    expect(pipe.transform('comida')).toBe('Alimentos');
    expect(pipe.transform('diversion')).toBe('Diversión');
  });

  it('si no conoce el id, lo regresa tal cual', () =>{
    expect(pipe.transform('mascotas' as Categoria)).toBe('mascotas');
  });
});