const containers = new Set([
  'paragraph',
  'heading',
  'quote',
  'list',
  'listitem',
  'link',
  'autolink',
  'table',
  'tablerow',
  'tablecell',
  'code',
  'layout-container',
  'layout-item',
  'card',
  'slot-container',
  'collapsible-container',
  'collapsible-title',
  'collapsible-content',
  'mark',
  'review',
]);
const leaves = new Set([
  'text',
  'hashtag',
  'emoji',
  'pullquote',
  'ruby',
  'mention',
  'specialText',
  'code-highlight',
  'linebreak',
  'tab',
  'horizontalrule',
  'equation',
  'image',
  'poll',
  'datetime',
]);
function safeStyle(style: unknown) {
  if (typeof style !== 'string' || style.length > 512) return false;
  return style
    .split(';')
    .every(
      (part) =>
        !part.trim() ||
        /^(?:(?:background-)?color:\s*(?:#[a-f\d]{3,8}|rgba?\([0-9., %]+\)|transparent)|font-size:\s*\d{1,3}(?:\.\d+)?px|font-family:\s*["']?[\w가-힣 -]+["']?)$/i.test(
          part.trim(),
        ),
    );
}
export function parseBody(raw: string) {
  if (!raw || Buffer.byteLength(raw) > 420 * 1024) return null;
  try {
    const { root } = JSON.parse(raw, (key, value) => {
      if (['__proto__', 'constructor', 'prototype'].includes(key)) throw Error();
      if ((key === 'style' || key === 'textStyle') && !safeStyle(value)) throw Error();
      if (key === 'url' && (typeof value !== 'string' || !/^https?:\/\/[^\s]+$/i.test(value))) throw Error();
      if (
        key === 'src' &&
        (typeof value !== 'string' || !/^data:image\/(png|jpeg|webp);base64,[a-z\d+/]+=*$/i.test(value))
      )
        throw Error();
      return value;
    });
    let size = 0,
      content = false;
    function valid(n: any, depth: number): boolean {
      if (!n || depth > 24 || ++size > 5000 || n.version !== 1) return false;
      if (n.type === 'heading' && !/^h[1-6]$/.test(n.tag)) return false;
      if ((n.type === 'link' || n.type === 'autolink') && !n.url) return false;
      if (n.type === 'image' && !n.src) return false;
      if (n.$slots && !Object.values(n.$slots).every((slot) => valid(slot, depth + 1))) return false;
      if (depth > 0 && leaves.has(n.type)) {
        if (n.children !== undefined) return false;
        if (
          ['text', 'hashtag', 'emoji', 'mention', 'ruby', 'specialText', 'code-highlight'].includes(n.type)
        ) {
          if (typeof n.text !== 'string') return false;
          if (n.text.trim()) content = true;
        }
        return true;
      }
      return (
        (depth === 0 ? n.type === 'root' : containers.has(n.type)) &&
        Array.isArray(n.children) &&
        n.children.every((c: unknown) => valid(c, depth + 1))
      );
    }
    return valid(root, 0) && content ? { root } : null;
  } catch {
    return null;
  }
}
