import { useEffect, useState } from 'preact/hooks';
import { ir, pedir } from '../lib/pedir';
import type { Carrera, NoticiaEntera } from '../nucleo/api';
import { UnaMateria } from './Carrera';
import { UnaNoticia } from './Noticias';

/** Solo en la demostración: muestra lo que se creó desde el panel. */
export default function Leer() {
  const p = new URLSearchParams(location.search), slug = p.get('noticia'), materia = p.get('materia');
  const [noticia, poner] = useState<NoticiaEntera>(), [carrera, ponerCarrera] = useState<Carrera>(), [falta, faltar] = useState(false);
  useEffect(() => {
    if (slug) pedir<NoticiaEntera>('GET', `/publico/noticias/${slug}`).then((n) => { document.title = `${n.titulo} | Psicopedagogía`; poner(n); }, () => faltar(true));
    else if (materia) pedir<Carrera>('GET', '/publico/carrera').then(ponerCarrera, () => faltar(true));
    else faltar(true);
  }, []);
  if (falta) return <div class="ancho"><h1>No está aquí</h1><a class="boton" href={ir('/noticias')}>Ver las noticias</a></div>;
  return noticia ? <UnaNoticia inicial={noticia} /> : carrera ? <UnaMateria inicial={carrera} slug={materia!} /> : <div class="ancho"><p role="status">Abriendo…</p></div>;
}
