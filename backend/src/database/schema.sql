-- =========================================
-- Store App - Esquema completo de base de datos
-- Listo para ejecutar en una BD nueva
-- ==========================================

BEGIN;

DROP TABLE IF EXISTS abonos CASCADE;
DROP TABLE IF EXISTS deudas CASCADE;
DROP TABLE IF EXISTS detalle_ventas CASCADE;
DROP TABLE IF EXISTS ventas CASCADE;
DROP TABLE IF EXISTS clientes CASCADE;
DROP TABLE IF EXISTS productos CASCADE;

-- ==========================
-- TABLA: productos
-- ==========================
CREATE TABLE productos (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    descripcion TEXT,
    precio_costo NUMERIC(10, 2) NOT NULL CHECK (precio_costo >= 0),
    precio_venta NUMERIC(10, 2) NOT NULL CHECK (precio_venta >= 0),
    stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ==========================
-- TABLA: clientes
-- ==========================
CREATE TABLE clientes (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    telefono VARCHAR(20),
    direccion VARCHAR(255),
    creado_en TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ==========================
-- TABLA: ventas (cabecera)
-- ==========================
CREATE TABLE ventas (
    id SERIAL PRIMARY KEY,
    cliente_id INTEGER NOT NULL REFERENCES clientes(id),
    fecha TIMESTAMP NOT NULL DEFAULT NOW(),
    total NUMERIC(10, 2) NOT NULL CHECK (total >= 0),
    monto_pagado NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (monto_pagado >= 0),
    monto_fiado NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (monto_fiado >= 0),
    CHECK (monto_pagado <= total),
    CHECK (monto_fiado = total - monto_pagado)
);

-- ==========================
-- TABLA: detalle_ventas
-- ==========================
CREATE TABLE detalle_ventas (
    id SERIAL PRIMARY KEY,
    venta_id INTEGER NOT NULL REFERENCES ventas(id) ON DELETE CASCADE,
    producto_id INTEGER NOT NULL REFERENCES productos(id),
    cantidad INTEGER NOT NULL CHECK (cantidad > 0),
    precio_unitario NUMERIC(10, 2) NOT NULL CHECK (precio_unitario >= 0),
    costo_unitario NUMERIC(10, 2) NOT NULL CHECK (costo_unitario >= 0)
);

-- ==========================
-- TABLA: deudas
-- ==========================
CREATE TABLE deudas (
    id SERIAL PRIMARY KEY,
    venta_id INTEGER NOT NULL REFERENCES ventas(id),
    cliente_id INTEGER NOT NULL REFERENCES clientes(id),
    monto_original NUMERIC(10, 2) NOT NULL CHECK (monto_original > 0),
    monto_pendiente NUMERIC(10, 2) NOT NULL CHECK (monto_pendiente >= 0),
    fecha_creacion TIMESTAMP NOT NULL DEFAULT NOW(),
    fecha_vencimiento DATE,
    estado VARCHAR(20) NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'pagada')),
    CHECK (monto_pendiente <= monto_original)
);

-- ==========================
-- TABLA: abonos
-- ==========================
CREATE TABLE abonos (
    id SERIAL PRIMARY KEY,
    deuda_id INTEGER NOT NULL REFERENCES deudas(id) ON DELETE CASCADE,
    monto NUMERIC(10, 2) NOT NULL CHECK (monto > 0),
    fecha TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ==========================
-- Índices para consultas frecuentes
-- ==========================
CREATE INDEX idx_productos_nombre ON productos(nombre);
CREATE INDEX idx_productos_activo ON productos(activo);
CREATE INDEX idx_clientes_nombre ON clientes(nombre);
CREATE INDEX idx_ventas_cliente_fecha ON ventas(cliente_id, fecha DESC);
CREATE INDEX idx_ventas_fecha ON ventas(fecha DESC);
CREATE INDEX idx_detalle_ventas_venta ON detalle_ventas(venta_id);
CREATE INDEX idx_detalle_ventas_producto ON detalle_ventas(producto_id);
CREATE INDEX idx_deudas_cliente_estado ON deudas(cliente_id, estado);
CREATE INDEX idx_deudas_estado_vencimiento ON deudas(estado, fecha_vencimiento);
CREATE INDEX idx_deudas_venta ON deudas(venta_id);
CREATE INDEX idx_abonos_deuda_fecha ON abonos(deuda_id, fecha);

COMMIT;
