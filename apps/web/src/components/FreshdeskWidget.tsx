import Script from 'next/script';

/** The Freshdesk help widget: the only third-party script on the site, rendered only when a widget id is configured. */
export default function FreshdeskWidget({ widgetId }: { widgetId: string }) {
  return (
    <>
      <Script id="freshdesk-widget-settings" strategy="afterInteractive">{`
window.fwSettings = { widget_id: ${JSON.stringify(widgetId)} };
!function(){if("function"!=typeof window.FreshworksWidget){var n=function(){n.q.push(arguments)};n.q=[],window.FreshworksWidget=n}}()
      `}</Script>
      <Script
        id="freshdesk-widget"
        src={`https://widget.freshworks.com/widgets/${widgetId}.js`}
        strategy="lazyOnload"
      />
    </>
  );
}
