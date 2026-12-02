/* ==========================================================================
   ARCHIVO: src/app/components/reservas/reservas-edit-dialog/reservas-edit-dialog.component.ts
   MÓDULO 4: Cotizaciones y Reservas (Kenny Ormaza Padilla)
   FUNCIÓN: Diálogo modal (MatDialog) sobrepuesto estilo vidrio para MODIFICAR
            los datos de una reserva turística (igual que Módulo 3 y Módulo 1).
   ========================================================================== */

import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  MatDialogActions,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
  MAT_DIALOG_DATA
} from '@angular/material/dialog';
import {
  EstadoReserva,
  MAXIMO_PASAJEROS,
  PaqueteCotizable,
  PreReserva,
  ReservasService,
  Temporada,
  calcularDesglose,
  tarifaDeTemporada
} from '../../../services/reservas.service';

export interface DialogDataReserva {
  reserva: PreReserva;
}

@Component({
  selector: 'app-reservas-edit-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogTitle, MatDialogContent, MatDialogActions],
  templateUrl: './reservas-edit-dialog.component.html',
  styleUrl: './reservas-edit-dialog.component.css'
})
export class ReservasEditDialogComponent {
  private readonly dialogRef = inject<MatDialogRef<ReservasEditDialogComponent, PreReserva | null>>(MatDialogRef);
  public readonly data: DialogDataReserva = inject(MAT_DIALOG_DATA);
  public readonly reservasService = inject(ReservasService);

  readonly temporadas: Temporada[] = ['Baja', 'Media', 'Alta'];
  readonly estados: EstadoReserva[] = ['Confirmada', 'Pendiente', 'Modificada'];

  // Copia de edición (borrador) con los datos actuales
  public borrador: PreReserva = { ...this.data.reserva };

  get paquetes(): PaqueteCotizable[] {
    return this.reservasService.paquetes();
  }

  get paqueteActual(): PaqueteCotizable | undefined {
    return this.paquetes.find((p) => p.id === this.borrador.paqueteId);
  }

  onPaqueteChange(): void {
    const pkg = this.paqueteActual;
    if (pkg) {
      this.borrador.paqueteNombre = pkg.nombre;
      this.borrador.region = pkg.region;
      this.recalcularTotal();
    }
  }

  // El cupón que ya tenía la reserva conserva su descuento aunque haya expirado
  get cuponInvalido(): boolean {
    const codigo = this.borrador.cuponCodigo.trim().toUpperCase();
    return (
      codigo !== '' &&
      codigo !== this.data.reserva.cuponCodigo &&
      this.reservasService.descuentoDeCupon(codigo) === null
    );
  }

  onCuponChange(): void {
    const codigo = this.borrador.cuponCodigo.trim().toUpperCase();
    if (codigo === '') {
      this.borrador.descuentoPct = 0;
    } else if (codigo === this.data.reserva.cuponCodigo) {
      this.borrador.descuentoPct = this.data.reserva.descuentoPct;
    } else {
      this.borrador.descuentoPct = this.reservasService.descuentoDeCupon(codigo) ?? 0;
    }
    this.recalcularTotal();
  }

  recalcularTotal(): void {
    const pkg = this.paqueteActual;
    if (!pkg) return;
    this.borrador.total = calcularDesglose(
      tarifaDeTemporada(pkg, this.borrador.temporada),
      this.borrador.adicionalesPorPersona,
      this.borrador.pasajeros,
      this.borrador.descuentoPct
    ).total;
  }

  get formularioValido(): boolean {
    return (
      this.borrador.cliente.trim().length >= 3 &&
      this.borrador.fechaSalida.trim().length > 0 &&
      this.borrador.pasajeros >= 1 &&
      this.borrador.pasajeros <= MAXIMO_PASAJEROS &&
      !this.cuponInvalido
    );
  }

  guardar(): void {
    if (!this.formularioValido) return;
    this.borrador.cliente = this.borrador.cliente.trim().toUpperCase();
    this.borrador.cuponCodigo = this.borrador.cuponCodigo.trim().toUpperCase();
    this.recalcularTotal();
    this.dialogRef.close(this.borrador);
  }

  cancelar(): void {
    this.dialogRef.close(null);
  }
}
