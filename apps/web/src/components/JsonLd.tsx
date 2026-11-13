/** A schema.org JSON-LD block. */
export default function JsonLd({ data }: { data: unknown }) {
  // Escaping "<" keeps a "</script>" inside any value (a business name, say)
  // from closing the element: stored-XSS defense in depth for semi-trusted data.
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
