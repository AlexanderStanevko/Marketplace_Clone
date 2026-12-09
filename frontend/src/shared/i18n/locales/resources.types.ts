import type { en } from './en';

type Translation<T> = {
  [K in keyof T]: T[K] extends string ? string : Translation<T[K]>;
} & {
  [
    K in Extract<keyof T, `${string}_other`> as K extends `${infer Key}_other`
      ? `${Key}_few` | `${Key}_many`
      : never
  ]: string;
};

export type TranslationResources = Translation<typeof en>;
