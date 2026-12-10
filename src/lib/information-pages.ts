export const informationPageSlugs = ['about', 'contact', 'privacy', 'api-docs']

export function isInformationPageSlug(slug: string) {
  return informationPageSlugs.includes(slug)
}
