# Psicopedagogía

Página para una carrera de Psicopedagogía, con su malla, noticias, un diccionario corto y un armador de horarios atendido por **Pulpi**, el pulpo de la carrera.

![Página de inicio](docs/inicio.png)

> Proyecto estudiantil. No es la página oficial de la Universidad Católica Boliviana. Las noticias, materias, docentes, horarios y precios son de ejemplo.

## Qué se puede hacer

- **Armar el horario.** Eliges hasta siete materias y dices qué no quieres: puentes, sábados, entrar temprano o salir tarde. La página prueba todas las combinaciones, muestra primero las que tienen menos puentes y permite imprimirlas.
- **Saber por qué no sale.** Si dos materias chocan siempre, dice cuáles. Si el problema es una condición, dice cuál aflojar.
- **Recorrer la malla** por semestre y por área, con una página para cada materia.
- **Leer noticias** y buscar en la **Psicopedia**, un diccionario de términos con consejos prácticos.
- **Probar la tienda** de Pulpi. El carrito funciona, pero no se cobra ni se envía nada.

| Armador de horarios | La carrera | En el celular |
| :---: | :---: | :---: |
| ![Armador de horarios](docs/horarios.png) | ![Malla curricular](docs/carrera.png) | <img src="docs/celular.png" alt="En el celular" width="220"> |

## El servidor

La página nueva funciona sin servidor. La aplicación completa, con su backend y su panel, está en [`version-original/`](version-original/) y se puede correr en tu computadora.

![Versión original](docs/version-original.png)

```mermaid
flowchart LR
  P["Página y panel<br/>React"] -->|"API REST, JWT"| S["Servidor<br/>Express"]
  S --> B[("MongoDB")]
  S --> A["Imágenes y comprobantes"]
  S --> C["Correos"]
```

| Parte | Qué resuelve |
| --- | --- |
| [Cuentas y permisos](version-original/middleware/authMiddleware.js) | Sesión con JWT y rutas solo para administradores |
| [Noticias](version-original/controllers/postControllers.js) | Editor con formato, categorías y comentarios moderados |
| [Horarios](version-original/controllers/scheduleController.js) | Materias, paralelos y horarios guardados en la cuenta |
| [Pedidos](version-original/controllers/orderController.js) | Carrito, comprobante de pago y aprobación |

## Correrlo en tu computadora

Con Node.js 22.12 o más nuevo:

```bash
git clone https://github.com/cesarveraa/psicopedagogia.git
cd psicopedagogia
npm install
npm run dev
```

`npm test` corre las pruebas del armador y de los datos. `npm run build` revisa los tipos y deja la página lista en `dist/`.

Está hecho con [Astro](https://astro.build) y TypeScript. Cada página se genera completa al compilar, con su título, descripción, dirección canónica y mapa del sitio, para que los buscadores la lean sin ejecutar nada.

## Publicarlo

En Vercel se importa el repositorio y no hace falta configurar nada: la dirección sale del propio proyecto. Con un dominio propio, se define `SITE_URL` (por ejemplo, `https://midominio.com`).

## Estructura

```text
src/
  datos/         carrera, noticias, psicopedia y productos
  lib/           armador de horarios y sus pruebas
  pages/         una por dirección
  layouts/       cabecera, pie y datos para buscadores
  componentes/   lista de materias y tarjeta de noticia
  estilos/       base.css
version-original/  la aplicación de 2024, con servidor y panel
```

## Historia

Nació en 2024 como proyecto final de Tecnología Web 1, para un cliente real: la dirección de Psicopedagogía de la UCB La Paz. Aquella versión usaba MongoDB, Express, React y Node, y tenía cuentas, panel de administración, editor de noticias y tienda. Está en [`version-original/`](version-original/) y todavía se puede correr.

Esta versión conserva a Pulpi, el armador de horarios, la Psicopedia y la tienda. Se agregó un diseño nuevo, las condiciones del horario con sus explicaciones y páginas listas para buscadores.

## Límites

- No hay servidor, cuentas ni pagos. El horario y el carrito quedan guardados en tu navegador.
- Las materias y los horarios no salen del plan de estudios oficial.
- Se probó en Chrome, en tamaño de escritorio y de celular.

## Equipo

- Cesar Vera
- Christian Mendoza
- Ignacio Garcia
- Manuel Delgadillo

## Contacto

Cesar Vera: [LinkedIn](https://www.linkedin.com/in/cesar-mateo-vera) o [cesar.vera.andrade@gmail.com](mailto:cesar.vera.andrade@gmail.com).
