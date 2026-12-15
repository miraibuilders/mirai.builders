import { jsonLdOrganization, jsonLdWebSite } from '@/lib/config/seo';

export function StructuredData() {
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [jsonLdOrganization(), jsonLdWebSite()],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }}
    />
  );
}

export default StructuredData;
