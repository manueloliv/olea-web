import { parseRichText } from '@/utils/richText';

export function RichText({ text }: { text: string }) {
  return <>{parseRichText(text)}</>;
}
