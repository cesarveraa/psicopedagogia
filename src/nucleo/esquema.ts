export const ESQUEMA = `
CREATE TABLE IF NOT EXISTS cuentas (
  id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, correo TEXT NOT NULL UNIQUE COLLATE NOCASE, clave TEXT NOT NULL,
  rol TEXT NOT NULL DEFAULT 'persona' CHECK (rol IN ('persona', 'atiende', 'admin')),
  tema TEXT NOT NULL DEFAULT '', activa INTEGER NOT NULL DEFAULT 1, creada INTEGER NOT NULL
);
-- De cada sesión se guarda solo la huella: con la base en la mano no se puede entrar.
CREATE TABLE IF NOT EXISTS sesiones (huella TEXT PRIMARY KEY, cuenta INTEGER NOT NULL REFERENCES cuentas ON DELETE CASCADE, vence INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS fotos (id INTEGER PRIMARY KEY, datos TEXT NOT NULL, de INTEGER REFERENCES cuentas ON DELETE CASCADE);

CREATE TABLE IF NOT EXISTS noticias (
  id INTEGER PRIMARY KEY, slug TEXT NOT NULL UNIQUE, titulo TEXT NOT NULL, fecha TEXT NOT NULL, area TEXT NOT NULL,
  resumen TEXT NOT NULL, texto TEXT NOT NULL, foto INTEGER REFERENCES fotos ON DELETE SET NULL, publicada INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS comentarios (
  id INTEGER PRIMARY KEY, noticia INTEGER NOT NULL REFERENCES noticias ON DELETE CASCADE, cuenta INTEGER NOT NULL REFERENCES cuentas ON DELETE CASCADE,
  responde INTEGER REFERENCES comentarios ON DELETE CASCADE, texto TEXT NOT NULL,
  estado TEXT NOT NULL DEFAULT 'espera' CHECK (estado IN ('espera', 'visible', 'oculto')), creado INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS comentarios_de ON comentarios (noticia, creado);
CREATE TABLE IF NOT EXISTS gustos (noticia INTEGER NOT NULL REFERENCES noticias ON DELETE CASCADE, cuenta INTEGER NOT NULL REFERENCES cuentas ON DELETE CASCADE, PRIMARY KEY (noticia, cuenta));

CREATE TABLE IF NOT EXISTS terminos (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, area TEXT NOT NULL, texto TEXT NOT NULL, ayuda TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS docentes (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, area TEXT NOT NULL, tema TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS cursos (id INTEGER PRIMARY KEY, titulo TEXT NOT NULL, tipo TEXT NOT NULL, duracion TEXT NOT NULL, texto TEXT NOT NULL, enlace TEXT NOT NULL DEFAULT '');
-- Los textos de cada página: se cambian desde el panel, pero no se crean ni se borran.
CREATE TABLE IF NOT EXISTS paginas (id INTEGER PRIMARY KEY, clave TEXT NOT NULL UNIQUE, donde TEXT NOT NULL, titulo TEXT NOT NULL, texto TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS actividades (
  id INTEGER PRIMARY KEY, grupo TEXT NOT NULL, titulo TEXT NOT NULL, detalle TEXT NOT NULL, texto TEXT NOT NULL, foto INTEGER REFERENCES fotos ON DELETE SET NULL, dibujo TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS frases (id INTEGER PRIMARY KEY, texto TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS materias (
  id INTEGER PRIMARY KEY, slug TEXT NOT NULL UNIQUE, nombre TEXT NOT NULL UNIQUE, area TEXT NOT NULL, semestre INTEGER NOT NULL, optativa INTEGER NOT NULL DEFAULT 0,
  creditos INTEGER NOT NULL, texto TEXT NOT NULL, requisito TEXT NOT NULL DEFAULT '', paralelos TEXT NOT NULL DEFAULT '[]'
);
CREATE TABLE IF NOT EXISTS horarios (cuenta INTEGER PRIMARY KEY REFERENCES cuentas ON DELETE CASCADE, datos TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS productos (
  id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, precio INTEGER NOT NULL, texto TEXT NOT NULL, foto INTEGER REFERENCES fotos ON DELETE SET NULL,
  fondo TEXT NOT NULL DEFAULT '#d6efb0', forma TEXT NOT NULL DEFAULT '', disponible INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS pedidos (
  id INTEGER PRIMARY KEY, cuenta INTEGER NOT NULL REFERENCES cuentas ON DELETE CASCADE, telefono TEXT NOT NULL, comprobante INTEGER REFERENCES fotos ON DELETE SET NULL,
  estado TEXT NOT NULL DEFAULT 'nuevo' CHECK (estado IN ('nuevo', 'aprobado', 'rechazado', 'entregado')), nota TEXT NOT NULL DEFAULT '', creado INTEGER NOT NULL
);
-- El nombre y el precio se copian: si el producto cambia después, el pedido no.
CREATE TABLE IF NOT EXISTS lineas (pedido INTEGER NOT NULL REFERENCES pedidos ON DELETE CASCADE, producto INTEGER REFERENCES productos ON DELETE SET NULL, nombre TEXT NOT NULL, precio INTEGER NOT NULL, cantidad INTEGER NOT NULL);

CREATE TABLE IF NOT EXISTS atencion (id INTEGER PRIMARY KEY, cuenta INTEGER NOT NULL REFERENCES cuentas ON DELETE CASCADE, dia INTEGER NOT NULL, desde TEXT NOT NULL, hasta TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS ausencias (cuenta INTEGER NOT NULL REFERENCES cuentas ON DELETE CASCADE, fecha TEXT NOT NULL, PRIMARY KEY (cuenta, fecha));
CREATE TABLE IF NOT EXISTS citas (
  id INTEGER PRIMARY KEY, quien INTEGER NOT NULL REFERENCES cuentas ON DELETE CASCADE, con INTEGER NOT NULL REFERENCES cuentas ON DELETE CASCADE,
  fecha TEXT NOT NULL, hora TEXT NOT NULL, motivo TEXT NOT NULL, modo TEXT NOT NULL CHECK (modo IN ('presencial', 'virtual')), nota TEXT NOT NULL DEFAULT '', apunte TEXT NOT NULL DEFAULT '',
  estado TEXT NOT NULL DEFAULT 'pedida' CHECK (estado IN ('pedida', 'confirmada', 'atendida', 'falto', 'cancelada')), creada INTEGER NOT NULL
);
-- Aunque dos personas pidan la misma hora a la vez, la base acepta una sola.
CREATE UNIQUE INDEX IF NOT EXISTS citas_con ON citas (con, fecha, hora) WHERE estado <> 'cancelada';
CREATE UNIQUE INDEX IF NOT EXISTS citas_quien ON citas (quien, fecha, hora) WHERE estado <> 'cancelada';
`;
