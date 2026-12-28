# Psicopedagogía

Página de una carrera de Psicopedagogía donde se puede pedir una cita con el gabinete, armar el horario del semestre y leer las noticias. Detrás hay un servidor y un panel para atender las citas y cambiar los contenidos. La acompaña **Pulpi**, el pulpo de la carrera.

**[Abrir la demostración](https://cesarveraa.github.io/psicopedagogia/)**: funciona entera en tu navegador, con cuentas inventadas para entrar como estudiante, como quien atiende o como administración.

![Página de inicio](docs/inicio.png)

> Proyecto estudiantil. No es la página oficial de la Universidad Católica Boliviana. Las noticias, materias, docentes, horarios, precios y citas son de ejemplo.

## Qué se puede hacer

- **Pedir una cita.** Eliges con quién, el día y la hora entre las que están libres de verdad. Desde tu cuenta la cambias o la cancelas hasta dos horas antes.
- **Armar el horario.** Eliges hasta siete materias y dices qué no quieres: puentes, sábados, entrar temprano o salir tarde. La página prueba todas las combinaciones, y si ninguna sirve, dice qué choca. Se imprime o se guarda en tu cuenta.
- **Recorrer la malla** por semestre y por área. Al pasar por una materia se marcan la que se necesita antes y las que abre después.
- **Conocer la carrera**: pregrado, posgrado, docentes, la Sociedad Científica Estudiantil, la Zona de Aprendizaje, las obras sociales y Sembrando Semillas.
- **Leer noticias**, comentarlas, y buscar en la **Psicopedia**, un diccionario corto con consejos prácticos.
- **Pedir algo de la tienda** de Pulpi con una foto del comprobante. No se cobra nada.

| Pedir una cita | Armar el horario |
| :---: | :---: |
| ![Elegir con quién, el día y la hora](docs/citas.png) | ![Armador de horarios](docs/horarios.png) |

| La malla | La Sociedad Científica Estudiantil |
| :---: | :---: |
| ![Malla por semestre y área](docs/malla.png) | ![Página de la SCE](docs/sce.png) |

## El panel

| Quien atiende | La administración |
| :---: | :---: |
| ![Agenda de citas](docs/agenda.png) | ![Resumen del panel](docs/panel.png) |

| | Estudiante | Atiende citas | Administración |
| --- | :---: | :---: | :---: |
| Pedir, cambiar y cancelar sus citas | Sí | Sí | Sí |
| Confirmar citas y anotar si la persona vino | | Las suyas | Todas |
| Leer el motivo y lo que contó la persona | Lo suyo | De sus citas | No |
| Escribir apuntes de una cita | | Solo los lee quien los escribe | No |
| Horas de atención y días libres | | Las suyas | Todas |
| Noticias, materias, docentes, cursos, Psicopedia, productos y frases | | | Sí |
| Textos y actividades de cada página | | | Sí |
| Revisar comentarios y pedidos, dar permisos a cuentas | | | Sí |

<p align="center"><img src="docs/celular.png" alt="La página en el celular" width="260"> <img src="docs/celular-agenda.png" alt="La agenda en el celular" width="260"></p>

## Correrlo en tu computadora

Con Docker, la página, el servidor y la base de datos:

```bash
git clone https://github.com/cesarveraa/psicopedagogia.git
cd psicopedagogia
docker compose up --build
```

Abre <http://localhost:4321>. También sirve con Node.js 24 o más nuevo: `npm install` y `npm run dev`.

Las dos formas crean estas cuentas de ejemplo, todas con la contraseña `pulpi-2024`:

| Correo | Entra como |
| --- | --- |
| `ana@example.com` | Estudiante |
| `teresa@example.com` | Atiende citas |
| `admin@example.com` | Administración |

### Para usarlo de verdad

Se copia esto a un archivo `.env` junto a `docker-compose.yml`, antes del primer arranque:

```ini
EJEMPLOS=0
ADMIN_CORREO=tu-correo
ADMIN_CLAVE=una-contraseña-larga
# Detrás de un dominio con HTTPS
HTTPS=1
INTERMEDIOS=1
```

Desde «Cuentas» se le da a cada profesional el permiso «Atiende citas», y desde «Horas de atención», su horario. Los datos quedan en el volumen `datos`: ese es el que hay que respaldar. Los contenidos de ejemplo se cambian o se borran desde el panel.

## Cómo está hecho

```mermaid
flowchart LR
  P["Páginas y panel<br/>Astro y Preact"] --> A["API<br/>src/nucleo"]
  A -->|"en el servidor"| N[("SQLite<br/>de Node.js")]
  A -->|"en la demostración"| W[("SQLite<br/>en el navegador")]
```

- **Una sola API.** Las reglas están en [`src/nucleo/`](src/nucleo/) y no saben dónde corren. El servidor y la demostración usan el mismo código, con la base en un archivo o dentro del navegador.
- **Una hora, una persona.** La base de datos impide que dos personas se queden con la misma hora, aunque la pidan a la vez.
- **Páginas listas para buscadores.** Llegan completas desde el servidor, con su título, descripción y mapa del sitio.
- **Cuentas.** Las contraseñas se guardan con scrypt y la sesión va en una cookie que el código de la página no puede leer.

```text
src/
  nucleo/      la API, las reglas de las citas, los contenidos y las tablas
  servidor/    la API en Node.js y las cuentas de ejemplo
  partes/      citas, horario, tienda, cuenta y panel
  pages/       una por dirección
  datos/       contenidos con los que empieza la base
  lib/         armador de horarios y la API dentro del navegador
pruebas/           reglas, armador y un recorrido en Chrome
version-original/  la aplicación de 2024
```

## Pruebas

```bash
npm test                                          # reglas y armador
npm run build && npm run test:navegador           # recorrido con el servidor
npm run build:demo && npm run test:navegador demo # el mismo, sin servidor
```

El recorrido crea una cuenta, pide una cita, la confirma desde el panel, publica una noticia, cambia la página de la SCE, revisa un comentario y aprueba un pedido. También comprueba que nada se salga de la pantalla a 1280, 390 y 320 px. Necesita Google Chrome.

## Historia

Nació en 2024 como proyecto final de Tecnología Web 1, para un cliente real: la dirección de Psicopedagogía de la UCB La Paz. Aquella versión usaba MongoDB, Express, React y Node, y tenía cuentas, panel de administración, editor de noticias y tienda. Está en [`version-original/`](version-original/) y todavía se puede correr.

![Versión original](docs/version-original.png)

Esta versión conserva a Pulpi, los colores, las tarjetas que giran, la malla, las secciones de la carrera, el armador de horarios, la Psicopedia, la tienda y el panel. Se agregaron las citas con su agenda, el permiso para quien atiende, las explicaciones del armador y la demostración sin servidor.

## Límites

- No manda correos: las confirmaciones se ven en la cuenta, y una contraseña olvidada la cambia la administración.
- Todavía no la usó un gabinete con personas reales.
- Las materias y los horarios no salen del plan de estudios oficial.
- Está pensada para un solo servidor, con la base en un archivo.
- Se probó en Chrome, en tamaño de escritorio y de celular.

## Equipo

- Cesar Vera
- Christian Mendoza
- Ignacio Garcia
- Manuel Delgadillo

## Contacto

Cesar Vera: [LinkedIn](https://www.linkedin.com/in/cesar-mateo-vera) o [cesar.vera.andrade@gmail.com](mailto:cesar.vera.andrade@gmail.com).
