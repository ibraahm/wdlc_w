import { page, section } from './build';

export default page([
  { type: 'hero', eyebrow: 'Compliance', title: 'Compliance Resources', subtitle: 'Helpful references for customers, agents, and partners.' },
  section([
    {
      type: 'cards', columns: 3,
      items: [
        { title: 'FinCEN', html: 'Financial Crimes Enforcement Network', href: 'https://www.fincen.gov', link: 'plain' },
        { title: 'OFAC', html: 'Office of Foreign Assets Control - U.S. Department of the Treasury', href: 'https://ofac.treasury.gov', link: 'plain' },
        { title: 'Consumer Financial Protection Bureau', html: 'Consumer financial education and complaint submission', href: 'https://www.consumerfinance.gov', link: 'plain' },
        { title: 'NMLS Consumer Access', html: 'Verify World Direct Link licenses and registration', href: 'https://www.nmlsconsumeraccess.org', link: 'plain' },
        { title: 'World Direct Link Help Center', html: 'Consumer disclosures and refund / error-resolution policy', href: '/us/support/help', link: 'plain' },
      ],
    },
  ], { title: 'External references' }),
]);
