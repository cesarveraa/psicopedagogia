# Versión original de Psicopedagogía (2024)

El proyecto final de Tecnología Web 1, hecho con MongoDB, Express, React y Node. La versión actual es [la página estática](../README.md).

![Inicio, armador de horarios, pedidos y editor de noticias](../docs/version-original.png)

- **Cuentas** con sesión por JWT, perfil y rol de administrador.
- **Panel de administración** para noticias, categorías, libros, productos, pedidos, comentarios, usuarios y los textos de las páginas, con gráficos de uso.
- **Editor de noticias** con formato e imágenes, comentarios moderados y «me gusta».
- **Tienda** con carrito, comprobante de pago y aprobación del pedido por correo.
- **Armador de horarios**: se eligen materias y paralelos, avisa los choques y guarda el horario en la cuenta.
- **Malla, docentes, posgrado y Psicopedia**, todo editable desde el panel.

## Cómo está hecha

```text
server.js      entrada del servidor
models/        modelos de Mongoose
controllers/   lógica de cada recurso
routes/        direcciones de la API
middleware/    sesión, permisos, errores y subida de archivos
services/      correos
client/        página y panel en React
```

## Correrla

Hace falta Node.js 20 o más nuevo y MongoDB en tu computadora (por ejemplo, `docker run -d -p 127.0.0.1:27017:27017 mongo:6`).

```bash
# 1. Servidor, en el puerto 5000
npm install
cp .env.example .env      # y cambia JWT_SECRET
npm run ejemplo           # materias, noticias y productos inventados
npm start

# 2. Página, en el puerto 3000, en otra terminal
cd client
npm install
npm start
```

Se entra al panel con `admin@example.com` y la contraseña `psico2024`. `npm run ejemplo` borra lo que haya en la base, por eso solo acepta una local.

## Sobre este código

Es el código de la universidad, con cambios chicos para que arranque hoy y se pueda publicar: se agregaron los datos de ejemplo, el servidor arranca con `tsx`, y las fotos y los datos de personas se cambiaron por imágenes y nombres neutros. El chat de Botpress necesita su propia configuración en `REACT_APP_BOTPRESS_CONFIG`.

Quedaron a medias el botón «Crear Horario Automáticamente», que sí funciona en la versión actual, y el cambio de contraseña por correo. Los envíos de correo no se volvieron a probar.

Se guarda como referencia y no está pensada para ponerse en línea tal cual: por ejemplo, las estadísticas del panel se pueden modificar sin iniciar sesión.

## Créditos

- Ignacio Garcia y Manuel Delgadillo: frontend
- Cesar Vera y Christian Mendoza: backend

La base del blog parte de una plantilla de Mohammad Rezaii, con licencia MIT ([licencia](client/LICENSE.md)).
