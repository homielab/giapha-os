/**
 * The inside of a CSS string for any text: every character that is not a plain
 * letter or digit becomes a hex escape, so the result is safe inside quotes
 * and inside a <style> element.
 */
export function cssString(text: string): string {
  return Array.from(text, (char) =>
    /[a-zA-Z0-9]/.test(char) ? char : `\\${char.codePointAt(0)!.toString(16)} `
  ).join('')
}
