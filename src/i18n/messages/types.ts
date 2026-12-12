/** The shape of English text with every value widened to string: other languages must match it key for key. */
export type Shape<T> = { [K in keyof T]: T[K] extends string ? string : Shape<T[K]> };
