# Guion del video grupal: AndesTravel UG

Cada integrante aparece en cámara y habla de su módulo. Duración sugerida: 12 a 14 minutos (ajustar si el docente fija otra).

**Antes de grabar:** ejecutar `ng serve`, abrir `http://localhost:4200/` en una ventana privada (arranca con los datos iniciales) y grabar en una sola pestaña sin recargar, porque cupones, perfiles y proveedores se reinician al recargar.

| # | Quién | Min. | Qué mostrar | Qué explicar en el código |
|:-:|:--|:-:|:--|:--|
| 1 | Jhon | 2:30 | Presentación del grupo y del proyecto. Acerca de. Login con clave errónea y correcta. Página principal. Mi sesión, crear un perfil, ficha y registro de accesos. | `AuthService.credencialesValidas`, `registrarAcceso`, `authGuard`, rutas hijas y parámetro `:usuario`. |
| 2 | Angie | 2:00 | Filtros por texto y región, itinerario, modificar un paquete y botón Cotizar. | `CatalogoService` (signals y localStorage), `paquetesFiltrados`. |
| 3 | Sebastián | 2:00 | Filtrar el directorio, registrar un proveedor, modificar y eliminar un hotel. | `ProveedoresService`, `proveedoresFiltrados`, diálogos de edición. |
| 4 | Matews | 1:45 | Ofertas por alianza, crear un cupón, pulsar Usar e Ir al cotizador. | `PromocionesService.consumirUso` y `estadoEfectivo`. |
| 5 | Kenny | 2:15 | Cotizar con cupón, ver el 12 %, generar la reserva, modificarla y pulsar Facturar. | `calcularDesglose`, `registrarReserva` (cupos del catálogo). |
| 6 | Danny | 2:00 | Cambiar la factura a Pagado, abrir el voucher, crear y filtrar una reseña. Cierre y Cerrar Sesión. | `facturarReserva`, `codigoVoucher`, reseñas. |

## Databinding: que cada integrante señale al menos un ejemplo en su módulo
- Interpolación `{{ }}`
- Property binding `[ ]`
- Event binding `( )`
- Two-way `[(ngModel)]`

## Frases de enlace
- Jhon a Angie: "Con la sesión iniciada, pasamos al catálogo."
- Angie a Sebastián: "Los paquetes necesitan proveedores y hospedaje."
- Sebastián a Matews: "Para vender usamos promociones."
- Matews a Kenny: "Este cupón llega al cotizador."
- Kenny a Danny: "La reserva ya tiene factura."
