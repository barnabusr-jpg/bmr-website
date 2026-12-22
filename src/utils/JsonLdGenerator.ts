// src/utils/JsonLdGenerator.ts

/**
 * Global Helper: Sanitizes text for JSON-LD structured data.
 * Strips ™ symbols for clean search crawler entity matching while preserving visual UI trademarks.
 */
export const sanitizeForJsonLd = (text: string): string => text.replace(/™/g, '');

export interface BaseMetadataProps {
  pageTitle: string;
  pageDescription: string;
  canonicalUrl: string;
}

/**
 * 1. BreadcrumbList Schema Generator
 */
export const getBreadcrumbJsonLd = (items: { name: string; item: string }[]) => {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    'itemListElement': items.map((crumb, index) => ({
      '@type': 'ListItem',
      'position': index + 1,
      'name': sanitizeForJsonLd(crumb.name),
      'item': crumb.item,
    })),
  };
};

/**
 * 2. Assessment / Diagnostic Landing Page Schema (/pulse-check)
 */
export const getAssessmentPageJsonLd = (props: BaseMetadataProps) => {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${props.canonicalUrl}#webpage`,
    'url': props.canonicalUrl,
    'name': sanitizeForJsonLd(props.pageTitle),
    'description': sanitizeForJsonLd(props.pageDescription),
    'mainEntity': {
      '@type': 'Action',
      'name': '10-Question Rework Tax Assessment',
      'target': {
        '@type': 'EntryPoint',
        'urlTemplate': props.canonicalUrl,
        'actionPlatform': ['http://schema.org/DesktopWebPlatform', 'http://schema.org/MobileWebPlatform'],
      },
      'result': {
        '@type': 'AssessmentReport',
        'name': 'Time Spent Ledger Assessment',
      },
    },
  };
};
