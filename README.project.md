# CargaCel MVP

Sistema para cobrar gasolina con número de celular usando CoDi en gasolineras mexicanas.

## Stack Tecnológico

- **Next.js 14+** con App Router
- **TypeScript** estricto
- **Tailwind CSS** para estilos
- **Firebase**: Firestore (base de datos y tiempo real)
- **Vitest** para pruebas unitarias
- **bcrypt** para hashing de PINs
- **qrcode** para códigos QR alternos

## Estructura del Proyecto

```
app/
  bomba/              # App Bomba (despachador)
  pagar/[id]/         # Pantalla CoDi simulada (cliente)
  ticket/[id]/        # Ticket y enlace facturación
  factura/[id]/       # Captura datos fiscales
  estacion/           # Portal gerente
  api/v1/...          # API REST
lib/
  dominio/            # Lógica de negocio pura + pruebas
  proveedores/        # Interfaces simuladas: CoDi, SMS, PAC, Tangem
  firebase/           # Clientes Admin y Web
scripts/
  seed.ts             # Datos iniciales
```

## Configuración Inicial

### 1. Instalar dependencias

```bash
npm install
```

### 2. Configurar Firebase

1. Crear proyecto en [Firebase Console](https://console.firebase.google.com)
2. Habilitar Firestore
3. Descargar credenciales del Admin SDK
4. Copiar configuración web del proyecto

### 3. Variables de entorno

Copiar `.env.example` a `.env.local` y completar:

```bash
cp .env.example .env.local
```

Editar `.env.local` con tus credenciales de Firebase.

### 4. Desplegar reglas de Firestore

```bash
firebase deploy --only firestore:rules
```

O copiar manualmente el contenido de `firestore.rules` a la consola de Firebase.

### 5. Cargar datos de prueba

```bash
npm run seed
```

Esto crea:
- Estación: "Gasolinera Texcoco"
- Bombas: 1, 2, 3, 4
- Despachador: "Luis" con PIN 1234

## Desarrollo

```bash
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000)

## Pruebas

```bash
npm run test
```

## Datos de Demo

**Despachador:**
- Nombre: Luis
- PIN: 1234

**Estación:**
- Nombre: Gasolinera Texcoco
- Límite por cobro: $5,000 MXN

## Reglas Técnicas

- **Montos**: siempre en centavos enteros (nunca flotantes)
- **Celular**: guardado como hash SHA-256 + últimos 4 dígitos
- **PIN**: guardado con bcrypt (nunca texto plano)
- **Eventos**: bitácora inmutable (solo inserción, nunca edición)
- **Proveedores**: todos simulados para el hackathon (CoDi, SPEI, PAC, SMS, Tangem Pay)

## Documentación

Ver carpeta `docs/` para:
- Visión y problema
- PRD del MVP
- Arquitectura
- Regulación y cumplimiento
- Integración Tangem (fase 2)

## Próximos Pasos

Ver `tasks.md` en `.kiro/specs/cargacel-mvp/` para las tareas pendientes del MVP.
