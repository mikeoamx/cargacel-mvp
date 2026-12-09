# Estructura

```
app/
  bomba/                 App Bomba (despachador): login PIN, captura, estado, QR, contingencias
  pagar/[id]/            Pantalla simulada de la app bancaria del cliente (CoDi)
  ticket/[id]/           Ticket y enlace para facturar
  factura/[id]/          Captura RFC, régimen, CP y genera CFDI simulado
  estacion/              Portal de la estación: ventas, corte, conciliación, contingencias
  api/v1/...             API según docs/03-arquitectura.md
lib/
  dominio/               Reglas de negocio puras (estados del cobro, corte, contingencias) + pruebas
  proveedores/           Interfaces y simulaciones: codi, notificaciones, facturacion, tarjeta
  firebase/              Clientes admin y web
scripts/seed.ts          Estación, bombas y despachadores de demo
demo/index.html          Referencia visual (no se modifica)
docs/                    Documentación del producto (fuente de verdad)
```
