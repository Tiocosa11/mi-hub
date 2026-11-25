import { Pipe, PipeTransform } from '@angular/core';
import { CATEGORIAS, Categoria } from './gasto';

@Pipe({
  name: 'nombreCategoria',
})
export class NombreCategoriaPipe implements PipeTransform {
  // Recibe el id ('comida') y regresa el texto que se ve ('Alimentos')
  transform(id: Categoria): string {
    return CATEGORIAS.find(c => c.id === id)?.nombre ?? id;
  }
}