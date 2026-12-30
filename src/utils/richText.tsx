import { Fragment, type ReactNode } from 'react';

export function parseRichText(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|~~[^~]+~~|\*[^*]+\*|_[^_]+_)/g).map((chunk, index) => {
    if (chunk.startsWith('**') && chunk.endsWith('**') && chunk.length > 4) {
      return <strong key={index}>{chunk.slice(2, -2)}</strong>;
    }
    if (chunk.startsWith('~~') && chunk.endsWith('~~') && chunk.length > 4) {
      return <s key={index}>{chunk.slice(2, -2)}</s>;
    }
    if (
      ((chunk.startsWith('*') && chunk.endsWith('*')) ||
        (chunk.startsWith('_') && chunk.endsWith('_'))) &&
      chunk.length > 2
    ) {
      return <em key={index}>{chunk.slice(1, -1)}</em>;
    }
    return <Fragment key={index}>{chunk}</Fragment>;
  });
}

export function wrapSelection(value: string, start: number, end: number, marker: string) {
  return {
    text: `${value.slice(0, start)}${marker}${value.slice(start, end)}${marker}${value.slice(end)}`,
    selectionStart: start + marker.length,
    selectionEnd: end + marker.length,
  };
}
