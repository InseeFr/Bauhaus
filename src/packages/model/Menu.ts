export interface UIMenuItem {
  path: string;
  pathKey: string | RegExp;
  attrs?: Record<string, string> | null;
  label: string;
  order: number;
  alignToRight?: boolean;
}
