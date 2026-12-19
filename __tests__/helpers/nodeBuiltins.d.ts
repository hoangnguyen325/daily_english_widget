declare const __dirname: string;

declare module 'node:fs' {
  export function readFileSync(filePath: string, encoding: 'utf8'): string;
}

declare module 'node:path' {
  export function resolve(...paths: string[]): string;
  export function join(...paths: string[]): string;
}
