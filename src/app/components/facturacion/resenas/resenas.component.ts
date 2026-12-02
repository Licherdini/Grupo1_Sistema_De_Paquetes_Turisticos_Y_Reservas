/* ==========================================================================
   ARCHIVO: src/app/components/facturacion/resenas/resenas.component.ts
   FUNCIÓN: Módulo 5, sección /facturacion/resenas. CRUD de reseñas post-viaje
            con formulario en la misma página y filtros por estrellas y paquete.
   ========================================================================== */

import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { FacturacionService, Resena } from '../../../services/facturacion.service';
import { CatalogoService } from '../../../services/catalogo.service';
import { IconoComponent } from '../../compartido/icono/icono.component';
import {
  ConfirmacionDialogoComponent,
  DatosConfirmacion
} from '../../compartido/confirmacion-dialogo/confirmacion-dialogo.component';

@Component({
  selector: 'app-resenas',
  standalone: true,
  imports: [CommonModule, FormsModule, IconoComponent],
  templateUrl: './resenas.component.html'
})
export class ResenasComponent {
  readonly facturacionService = inject(FacturacionService);
  private readonly catalogo = inject(CatalogoService);
  private readonly dialog = inject(MatDialog);

  readonly estrellas: number[] = [1, 2, 3, 4, 5];

  // Filtros (0 = todas las calificaciones, '' = todos los paquetes)
  filtroPuntuacion: number = 0;
  filtroPaquete: string = '';

  // Formulario: editandoId = null significa crear
  editandoId: number | null = null;
  borrador: Omit<Resena, 'id'> = this.borradorVacio();

  get paquetes(): string[] {
    const delCatalogo = this.catalogo.paquetes().map((p) => p.nombre);
    const conResena = this.facturacionService.resenas().map((r) => r.paquete);
    return [...new Set([...delCatalogo, ...conResena])];
  }

  resenasFiltradas(): Resena[] {
    return this.facturacionService.resenas().filter(
      (r) =>
        (this.filtroPuntuacion === 0 || r.puntuacion === this.filtroPuntuacion) &&
        (this.filtroPaquete === '' || r.paquete === this.filtroPaquete)
    );
  }

  formularioValido(): boolean {
    return (
      this.borrador.cliente.trim().length >= 3 &&
      this.borrador.paquete !== '' &&
      this.borrador.comentario.trim().length >= 5
    );
  }

  guardar(): void {
    if (!this.formularioValido()) {
      return;
    }
    const datos = {
      ...this.borrador,
      cliente: this.borrador.cliente.trim(),
      comentario: this.borrador.comentario.trim()
    };
    if (this.editandoId === null) {
      this.facturacionService.crearResena(datos);
    } else {
      this.facturacionService.actualizarResena(this.editandoId, datos);
    }
    this.cancelar();
  }

  editar(resena: Resena): void {
    const { id, ...datos } = resena;
    this.editandoId = id;
    this.borrador = datos;
  }

  cancelar(): void {
    this.editandoId = null;
    this.borrador = this.borradorVacio();
  }

  async eliminar(resena: Resena): Promise<void> {
    const confirmado = await firstValueFrom(
      this.dialog
        .open<ConfirmacionDialogoComponent, DatosConfirmacion, boolean>(ConfirmacionDialogoComponent, {
          panelClass: 'dialogo-vidrio',
          data: {
            titulo: 'Eliminar reseña',
            mensaje: `¿Eliminar la reseña de "${resena.cliente}"? Esta acción no se puede deshacer.`,
            tipo: 'peligro',
            textoConfirmar: 'Sí, eliminar'
          }
        })
        .afterClosed()
    );
    if (confirmado === true) {
      this.facturacionService.eliminarResena(resena.id);
      if (this.editandoId === resena.id) {
        this.cancelar();
      }
    }
  }

  private borradorVacio(): Omit<Resena, 'id'> {
    return { cliente: '', paquete: '', puntuacion: 5, comentario: '' };
  }
}
