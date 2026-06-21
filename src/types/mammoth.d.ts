declare module 'mammoth' {
  export interface Result {
    value: string;
    messages: string[];
  }
  export interface Options {
    arrayBuffer: ArrayBuffer;
  }
  export function extractRawText(options: Options): Promise<Result>;
}
