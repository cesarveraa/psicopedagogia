/** El texto de las noticias: párrafos, `## subtítulos`, `- listas`, **negrita** y [enlaces](https://…). Todo lo demás sale tal cual, sin HTML. */
const seguro = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const linea = (t: string) => seguro(t)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" rel="noopener nofollow">$1</a>');

export function aHtml(texto: string): string {
  return texto.replace(/\r/g, '').split(/\n{2,}/).map((b) => b.trim()).filter(Boolean).map((b) => {
    if (b.startsWith('## ')) {
      const [titulo, ...resto] = b.slice(3).split('\n');
      return `<h2>${linea(titulo)}</h2>${resto.length ? aHtml(resto.join('\n')) : ''}`;
    }
    const filas = b.split('\n');
    if (filas.every((f) => /^- /.test(f))) return `<ul>${filas.map((f) => `<li>${linea(f.slice(2))}</li>`).join('')}</ul>`;
    return `<p>${filas.map(linea).join('<br>')}</p>`;
  }).join('');
}
