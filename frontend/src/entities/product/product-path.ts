export const catalogPath = '/products';
export const productSlugParam = 'slug';
export const productRoute = `${catalogPath}/:${productSlugParam}`;

const maxSlugLength = 180;
const reservedSlug = 'filters';
const productSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function productPath(slug: string) {
  return slug !== reservedSlug && slug.length <= maxSlugLength && productSlug.test(slug)
    ? `${catalogPath}/${slug}`
    : null;
}
