/**
 * CMS legal / FAQ documents — keys match Content model + seed JSON.
 */
export const LEGAL_DOCUMENTS = [
  {
    id: 'faq',
    key: 'legal-faq',
    label: 'FAQ',
    titleDefault: 'Frequently Asked Questions',
    href: '/cms/legal/faq',
    publicPath: '/faq',
    kind: 'faq',
  },
  {
    id: 'privacy',
    key: 'legal-privacy',
    label: 'Privacy',
    titleDefault: 'Privacy Policy',
    href: '/cms/legal/privacy',
    publicPath: '/privacy',
    kind: 'legal',
  },
  {
    id: 'terms',
    key: 'legal-terms',
    label: 'Terms',
    titleDefault: 'Terms of Use',
    href: '/cms/legal/terms',
    publicPath: '/terms',
    kind: 'legal',
  },
  {
    id: 'cookies',
    key: 'legal-cookies',
    label: 'Cookies',
    titleDefault: 'Cookie Notice',
    href: '/cms/legal/cookies',
    publicPath: '/cookies',
    kind: 'legal',
  },
]

export function getLegalDocument(idOrKey) {
  return (
    LEGAL_DOCUMENTS.find((d) => d.id === idOrKey || d.key === idOrKey) || null
  )
}
