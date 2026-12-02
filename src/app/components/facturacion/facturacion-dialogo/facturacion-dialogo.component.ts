/* ==========================================================================
   ARCHIVO: facturacion-dialogo.component.ts
   FUNCIÓN: Módulo 5. Diálogo (MatDialog) para CREAR o MODIFICAR una factura.
            Recibe la factura vía MAT_DIALOG_DATA (null = crear) y devuelve
            el objeto al cerrar con "Guardar".
   ========================================================================== */

import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle
} from '@angular/material/dialog';
import {
  ESTADOS_PAGO,
  EstadoPagoFactura,
  Factura,
  METODOS_PAGO,
  MetodoPago
} from '../../../services/facturacion.service';

@Component({
  selector: 'app-facturacion-dialogo',
  standalone: true,
  imports: [CommonModule, FormsModule, MatDialogTitle, MatDialogContent, MatDialogActions],
  templateUrl: './facturacion-dialogo.component.html'
})
export class FacturacionDialogoComponent {
  private dialogRef = inject<MatDialogRef<FacturacionDialogoComponent, Factura | null>>(MatDialogRef);
  readonly datos = inject<Factura | null>(MAT_DIALOG_DATA);

  readonly estados = ESTADOS_PAGO;
  readonly metodos = METODOS_PAGO;

  // Campos editables (two-way binding)
  cliente: string = this.datos?.cliente ?? '';
  paqueteTuristico: string = this.datos?.paqueteTuristico ?? '';
  montoTotal: number = this.datos?.montoTotal ?? 0;
  estadoPago: EstadoPagoFactura = this.datos?.estadoPago ?? 'Pendiente';
  metodoPago: MetodoPago = this.datos?.metodoPago ?? 'Transferencia';

  get formularioValido(): boolean {
    return (
      this.cliente.trim().length >= 3 &&
      this.paqueteTuristico.trim().length >= 3 &&
      this.montoTotal > 0
    );
  }

  guardar(): void {
    if (!this.formularioValido) {
      return;
    }
    // Al crear, idFactura y fechaEmision los asigna el servicio
    this.dialogRef.close({
      ...(this.datos ?? { idFactura: '', fechaEmision: '' }),
      cliente: this.cliente.trim(),
      paqueteTuristico: this.paqueteTuristico.trim(),
      montoTotal: this.montoTotal,
      estadoPago: this.estadoPago,
      metodoPago: this.metodoPago
    });
  }

  cancelar(): void {
    this.dialogRef.close(null);
  }
}
