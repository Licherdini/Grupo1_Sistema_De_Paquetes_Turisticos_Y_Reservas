/* ==========================================================================
   ARCHIVO: src/app/components/facturacion/comprobantes/comprobantes.component.ts
   FUNCIÓN: Módulo 5, sección /facturacion/comprobantes. Muestra en la misma
            página (sin ventanas emergentes) el voucher de una factura con pago
            confirmado: estado Pagado o Abono Parcial.
   ========================================================================== */

import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Factura, FacturacionService, codigoVoucher } from '../../../services/facturacion.service';

@Component({
  selector: 'app-comprobantes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './comprobantes.component.html',
  styleUrl: '../facturacion.component.css'
})
export class ComprobantesComponent {
  readonly facturacionService = inject(FacturacionService);
  readonly codigoVoucher = codigoVoucher;

  // La tabla de facturas envía ?factura=FAC-0001
  seleccionada: string = inject(ActivatedRoute).snapshot.queryParamMap.get('factura') ?? '';

  get factura(): Factura | undefined {
    return this.facturacionService.obtenerFacturas().find((f) => f.idFactura === this.seleccionada);
  }

  pagoConfirmado(factura: Factura): boolean {
    return factura.estadoPago === 'Pagado' || factura.estadoPago === 'Abono Parcial';
  }
}
