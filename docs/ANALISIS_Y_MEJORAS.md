# Análisis del sistema + plan de mejoras

Fecha: 2026-11-27 · Alcance: `backend/` (Express + PostgreSQL) y `frontend/` (React + Vite).

---

## 1. Resumen ejecutivo

| Ítem | Estado |
|---|---|
| Cliente saldado debía desaparecer de Fiados | ✅ Corregido (causa: coma flotante) |
| Pago global con múltiples deudas | ✅ Ahora es una sola transacción atómica |
| Registros "fantasma" históricos (`pendiente` con `$0.00`) | ✅ Migración SQL + doble filtro en la API |
| Validaciones de montos, IDs, fechas y stock | ✅ Endurecidas en backend |
| N+1 de peticiones al cargar clientes / Excel | ✅ Eliminado |
| Errores de UI (feedback, Escape, timezone, fechas) | ✅ Corregidos |
| Rediseño minimalista con transiciones suaves | ✅ Aplicado en los 5 módulos y el shell |
| Tema oscuro | ✅ Predeterminado, conmutable desde la topbar y persistente (`localStorage`) |
| Ventas: filtro por fecha/cliente en servidor | ✅ Implementado |
| Historial crediticio completo por cliente | ✅ Deudas + abonos + compras en 3 consultas |
| Ver productos de cada venta | ✅ Modal bajo demanda (`GET /ventas/:id`) |
| Bundle inicial / code splitting | ✅ 723 kB → ~278 kB (88 kB gzip) |
| Autenticación, auditoría, paginación | 📋 Recomendado (P1/P2, ver §7) |

**Verificación local:** `npm run lint` ✅ y `npm run build` ✅ en `frontend/`; `node --check` ✅ en todos los `.js` del backend; `npm test` ✅ (5 pruebas del cálculo en centavos y validaciones). **No se ejecutó contra la base de datos real**: hay que aplicar la migración del §6.

---

## 2. Mapa del sistema

```mermaid
flowchart LR
  UI[React + Vite\n5 módulos] -->|axios /api| API[Express]
  API --> DB[(PostgreSQL)]
  subgraph Dominio
    DB --- P[productos]
    DB --- C[clientes]
    DB --- V[ventas + detalle]
    DB --- D[deudas]
    DB --- A[abonos]
  end
  V -->|fiado > 0| D
  D -->|abono| A
  A -->|saldo = 0| D
```

Módulos: Productos, Clientes, Ventas, **Fiados**, Reportes (gráfico + exportación Excel).

---

## 3. Bug principal: deuda "fantasma" después de saldar

### Síntoma
Se aplica el pago total, el backend guarda `estado = 'pendiente'` con `monto_pendiente = 0.00` y el cliente **sigue figurando en Fiados** con `$0.00`.

### Causa raíz (reproducida)
`Number()` de `NUMERIC` de PostgreSQL + aritmética binaria:

```
Grupo: 10.10 + 20.20  →  total JS = 30.299999999999997
"Saldar cuenta completa" envía 30.299999999999997
Abono a la deuda de 20.20 → 20.20 - 20.199999999999996 = 3.552713678800501e-15
3.55e-15 > 0  →  estado = 'pendiente'
NUMERIC(10,2) redondea a 0.00  →  GET /api/deudas lo devuelve como pendiente
```

### Corrección aplicada

```mermaid
sequenceDiagram
  participant U as Usuario
  participant F as FiadosPage
  participant B as API (1 transacción)
  participant DB as PostgreSQL

  U->>F: Saldar cuenta completa
  F->>F: monto en centavos (entero) + toFixed(2)
  F->>B: POST /deudas/cliente/:id/abonos
  B->>DB: BEGIN + SELECT ... FOR UPDATE de todas las deudas
  loop FIFO, deuda más antigua primero
    B->>DB: INSERT abono + UPDATE deuda (centavos)
    B->>B: saldo == 0 → estado 'pagada'
  end
  B->>DB: COMMIT (o ROLLBACK completo si falla)
  B-->>F: cuenta_saldada: true
  F->>F: quita al cliente del estado al instante + recarga
  F-->>U: "¡Cuenta saldada! Ya no aparece en Fiados"
```

Tres capas de defensa:

1. **Cálculo en centavos** (`Math.round(valor * 100)`) en backend y frontend → un pago exacto cierra en `0`, nunca en `3.55e-15`.
2. **Filtro en la consulta**: `WHERE estado='pendiente' AND monto_pendiente > 0` → los registros históricos no se muestran.
3. **Trigger + constraint en DB** (`migration_fiados_saldados.sql`) → el estado siempre se deriva del saldo, aunque otro código escriba en la tabla.

> No se **borran** las deudas ni los abonos: se marcan como `pagada`. Así se conserva el historial para reportes/auditoría, pero desaparecen del módulo de cobranza, que es lo pedido.

---

## 4. Mejoras por categoría

### 4.1 Validación

| Antes | Después | Riesgo evitado |
|---|---|---|
| `if (!monto \|\| monto <= 0)` aceptaba más de 2 decimales y valores raros | `parseMonto()` con `Number.isFinite`, > 0 y máximo 2 decimales | Montos corruptos / redondeos invisibles |
| IDs sin validar (`/clientes/abc`) | `esIdValido()` en todas las rutas de deudas, clientes, productos, ventas | Errores SQL opacos |
| `PUT /productos/:id` parcial sobrescribía campos con `NULL` | Se fusiona con el registro actual y se valida | Pérdida de datos del producto |
| Borrar cliente/producto en uso → SQL raw 500 | `23503` → **409** con mensaje claro | Confusión del usuario ante FK |
| `productos: [{foo:1}]` llegaba a SQL | Validación de `producto_id` y `cantidad` entera > 0 | Inserciones inválidas |
| Fechas de reporte cualquiera / invertidas | Formato `AAAA-MM-DD` y `inicio <= fin` → 400 | Consultas con fechas imposibles |
| `alert()` por error de monto | Validación en centavos + mensaje inline en el modal | Mejor feedback |

### 4.2 Interfaz

| Mejora | Detalle |
|---|---|
| Feedback de cobro | Aviso verde "¡Cuenta saldada!" (auto-oculto a los 6 s) o aviso rojo con el error del servidor |
| Botón deshabilitado | "Aplicar pago global" se desactiva si el monto es 0 o supera el saldo |
| Saldo exacto | "Saldar cuenta completa" usa `toFixed(2)` → nunca envía `30.299999999999997` |
| Modal accesible | Cierre con `Escape`, clic fuera, `role="dialog"`, scroll del fondo bloqueado, `aria-invalid` |
| Error de carga | Estado de error con botón **Reintentar** (antes solo `console.error`) |
| Icons | `UserCheck` para clientes con deuda, `CreditCard` en la acción de cobro, `DollarSign` en el resumen |
| Fechas | Cálculo local (no UTC) en Ventas y Reportes; agrupación del gráfico por `YYYY-MM-DD` ordenado (antes por texto locale y `.reverse()`) |
| Vencimientos | `31/01 + 1 mes → 28/02`, no `03/03` |

### 4.2.1 Rediseño visual y transiciones

| Cambio | Detalle |
|---|---|
| Lenguaje visual único | Tokens en `index.css` (`@theme`): neutros cálidos + verde de marca, tipografía del sistema (0 requests de fuentes), tarjetas, chips, labels, inputs y estados de carga compartidos |
| Shell responsive | Sidebar plegable en escritorio (264 ↔ 84 px) y *off-canvas* en móvil, con topbar sticky |
| Transiciones suaves | Solo `opacity`/`transform` (compuestos por GPU): entrada de página al cambiar de ruta (340 ms), modales (280 ms), hover de tarjetas y botones; sin librerías de animación |
| Accesibilidad | `@media (prefers-reduced-motion: reduce)` desactiva animaciones; foco restaurado al cerrar modales; `aria-*` en botones y diálogos |
| Percepción de carga | Esqueletos animados en Reportes y `LoadingState` en el resto; los cambios de datos no "parpadean" |
| Tema oscuro | Se redefinen las variables de color de Tailwind bajo `.dark`: el mismo diseño se adapta sin duplicar clases `dark:`; `color-scheme: dark` para inputs nativos; transición de 240 ms al cambiar; se aplica antes del primer paint para evitar el flash blanco |

### 4.2.2 Ventas: filtros e historial

| Función | Implementación |
|---|---|
| Filtrar por fecha | Presets 7/30/90 días o rango libre; `GET /api/ventas?fecha_inicio=&fecha_fin=` filtra en SQL con validación de fechas |
| Filtrar por cliente | `?cliente_id=` opcional, validado con `esIdValido()` |
| Estadísticas del período | Las 4 tarjetas se calculan sobre el resultset filtrado, no sobre todo el historial |
| Historial de deuda del cliente | `GET /api/deudas/cliente/:id` (pendientes + pagadas, con total abonado y cantidad de abonos por `LATERAL`) + `GET /api/deudas/cliente/:id/abonos`. Modal con pestañas Deudas/Abonos/Ventas y barras de progreso |
| Productos de cada venta | Botón "ver productos" por fila; `GET /api/ventas/:id` trae `detalles` (nombre, cantidad, precio y costo) solo cuando se abre el modal |
| Resumen de productos en la tabla | `STRING_AGG` en un `LEFT JOIN LATERAL` de `getAllVentas`: un solo viaje a la BD, sin N+1 |

### 4.3 Rendimiento

| Antes | Después |
|---|---|
| ClientesPage: **1 + N peticiones** (una por cliente para su deuda) | `GET /api/clientes` devuelve `deuda_total` con un `LEFT JOIN` agregado → **1 petición** |
| Excel: **1 + N peticiones** al calular deudas | `getTotalesDeudaPorClientes()` con `ANY($1::int[])` → **1 consulta** |
| Filtros y agrupaciones recalculados en cada render | `useMemo` en Fiados, Clientes, Ventas, Productos y Reportes |
| Sin índices en `deudas` para filtros frecuentes | `idx_deudas_cliente_estado` e `idx_deudas_estado_vencimiento` |
| Cada abono era una request distinta desde el browser | 1 request atómica por cobro global |
| Ventas descargaba todo el historial y filtraba en JS | Filtros en SQL + resumen de productos agregado en la misma consulta |
| Detalle de cada venta (N requests) | 1 request bajo demanda al abrir el modal |
| Bundle inicial de 723 kB / 218 kB gzip | `React.lazy` por ruta: entry ~278 kB / 88 kB gzip; Reportes (recharts, 353 kB) se carga solo al visitarlo |
| Animaciones costosas | Solo propiedades compuestas + `prefers-reduced-motion`; sin librerías de animación |

> Efecto colateral positivo: el badge "Debe: $X" del selector de clientes en Ventas ahora funciona (antes `deuda_total` llegaba `undefined`). Se normaliza `NUMERIC → Number` al cargar para evitar concatenaciones de strings.

### 4.4 Errores a futuro

| Riesgo | Mitigación implementada |
|---|---|
| Pago a medias si falla la 2ª deuda del cliente | `BEGIN/COMMIT/ROLLBACK` en `crearAbonoGlobalCliente` con `FOR UPDATE` en orden determinista (sin deadlocks) |
| Doble cobro concurrente | Bloqueo `FOR UPDATE` sobre las deudas del cliente |
| Otro código marque `pendiente` con saldo 0 | Trigger `BEFORE INSERT OR UPDATE OF monto_pendiente` |
| Saldo negativo | `CHECK (monto_pendiente >= 0)` |
| Frontend desplegado apuntando a `localhost` | `VITE_API_URL` (`.env.example`) + `FRONTEND_ORIGIN` para CORS |
| Respuestas HTML inesperadas | Middleware 404 JSON + manejador global de errores + `/health` |
| Cuerpo JSON gigante | `express.json({ limit: '1mb' })` y `timeout: 15000` en axios |
| Bundle grande (723 kB) | ✅ Resuelto: code splitting por ruta (ver §4.3) |

---

## 5. Antes / Después del módulo Fiados

```text
ANTES                                   DESPUÉS
─────────────────────────────────────    ─────────────────────────────────────
Cliente A   $0.00   ← fantasma          (no aparece)
Cliente B   $0.00   ← fantasma          (no aparece)
Cliente C   $30.30  ← real              Cliente C   $30.30  ← real
                                         + aviso de éxito al saldar
```

---

## 6. Pasos para aplicar

1. **Base de datos** (una vez), desde `backend/`:

   ```powershell
   npm run migrate:fiados
   ```

   El script `src/database/runMigration.js` usa la misma conexión que el servidor
   (`DATABASE_URL` o `DB_*` del `.env`) y ejecuta
   `migration_fiados_saldados.sql` dentro de una transacción. Es idempotente:
   sanea registros viejos, crea el trigger, el constraint y los índices.
   Alternativas: pegar el SQL en el editor de Neon/Render, o
   `psql "$env:DATABASE_URL" -f src/database/migration_fiados_saldados.sql`.
2. **Backend**: `npm install` (si hace falta) y `npm run dev`. Verificar `GET /health`.
3. **Frontend**: copiar `frontend/.env.example` a `frontend/.env` y ajustar
   `VITE_API_URL` si el backend no está en `localhost:3000`. Luego `npm run dev`.
4. Probar: cobrar una cuenta completa → el cliente desaparece de Fiados y el
   aviso confirma "Cuenta saldada". Recargar la página: sigue sin aparecer.

---

## 7. Roadmap recomendado (no implementado)

**P1 — próximo sprint**
- [x] Tests unitarios de `aCentavos`/`parseMonto` y del caso `10.10 + 20.20` (`backend/src/utils/validators.test.js`).
- [x] `React.lazy` por ruta para bajar el bundle inicial (723 → 278 kB).
- [ ] Tests de integración con una BD de prueba (transacciones, `FOR UPDATE`, trigger).
- [ ] Autenticación + roles (cajero / administrador) y auditoría de quién aplica cada abono.
- [ ] Paginación/virtualización en tablas de Ventas e Inventario (los filtros por fecha ya limitan el resultset).

**P2 — robustez**
- [ ] Columna `version` para control optimista y detectar cambios concurrentes.
- [ ] Endpoint de reversión de abonos (con auditoría, nunca borrado físico).
- [ ] Notificaciones de vencimientos (recordatorios) y dashboard de cobranza.
- [ ] CI con `lint + build + tests` y healthcheck en el deploy.

---

## 8. Archivos tocados

**Backend**

- `src/utils/validators.js` y `src/utils/validators.test.js` (nuevos)
- `src/models/deudaModel.js` — centavos, transacción atómica, filtros, historial con abonos agregados
- `src/controllers/deudaController.js` — `postAbonoGlobal` y `getAbonosCliente`
- `src/routes/deudaRoutes.js` — `POST /cliente/:clienteId/abonos`, `GET /cliente/:clienteId/abonos`
- `src/models/ventaModel.js` — `getAllVentas` con filtros y resumen de productos por `LATERAL`
- `src/controllers/ventaController.js` — validación de `fecha_inicio`, `fecha_fin` y `cliente_id`
- `src/models/clienteModel.js` — `deuda_total` en una consulta
- `src/controllers/{cliente,producto,venta,reporte}Controller.js` — validaciones
- `src/server.js` — health, 404/errores JSON, CORS configurable
- `src/database/migration_fiados_saldados.sql` y `src/database/runMigration.js` (nuevos; `npm run migrate:fiados`)
- `package.json` — script `migrate:fiados` y `test`
- `.env.example` (nuevo)

**Frontend**

- `src/pages/FiadosPage.jsx` — pago global, centavos, avisos, `useMemo`, barra de progreso
- `src/pages/VentasPage.jsx` — filtros por fecha/cliente, historial del cliente, detalle de productos
- `src/pages/{Clientes,Productos,Reportes}Page.jsx` — mismo lenguaje visual, estados vacíos y errores inline
- `src/index.css` — tokens, estados base, animaciones, `prefers-reduced-motion` y paleta oscura
- `index.html` — aplicación del tema oscuro antes del primer paint
- `src/App.jsx` — `React.lazy` por ruta + `Suspense`
- `src/layouts/MainLayout.jsx` y `src/components/{Sidebar,Topbar}.jsx` — shell responsive con transición de ruta
- `src/components/ThemeToggle.jsx` (nuevo) — conmutador persistente de tema
- `src/components/ui.jsx` — primitivas compartidas (`PageHeader`, `Card`, `SearchInput`, `EmptyState`, `Segmented`, `Field`, `Avatar`, etc.)
- `src/components/{DetalleVentaModal,HistorialClienteModal}.jsx` (nuevos)
- `src/components/{Modal,Button,Badge,StatCard}.jsx` — accesibilidad, estados de carga y estilos
- `src/api/{axios,deudas,ventas}.js` — `VITE_API_URL`, filtros y nuevos endpoints
- `.env.example` (nuevo)
- `docs/ANALISIS_Y_MEJORAS.md` (este documento)
