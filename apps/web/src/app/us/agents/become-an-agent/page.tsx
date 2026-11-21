import { APPLICATION_KEYS, DEFAULT_DRAFT_TIMEOUT_MINUTES } from '@wdlc/shared/public-site/settings';
import { pageMetadata } from '@/lib/page-metadata';
import { routes } from '@/lib/routes';
import { company } from '@/lib/company';
import { Section, PageHero, ButtonPrimary } from '@/components/ui';
import ProofBar from '@/components/ProofBar';
import AgentApplicationForm from './_form/AgentApplicationForm';
import { getCmsForm, getCmsSetting } from '@/lib/cms';

export const metadata = pageMetadata(routes.becomeAgent, {
    title: 'Become an Agent',
    description: 'Partner with World Direct Link to offer money transfer services, earn commissions, and serve your community with ongoing support.',
  });

// Line icons (24px grid) for the benefits list.
const BENEFITS = [
  { icon: 'M12 3a9 9 0 100 18 9 9 0 000-18zm0 4v10m2.5-7.5H11a1.75 1.75 0 000 3.5h2a1.75 1.75 0 010 3.5H9.5', text: 'Earn commissions on every transfer - no upfront fees' },
  { icon: 'M4 10v10h16V10M3 10l2-6h14l2 6H3zm7 10v-6h4v6', text: `Serve your community with a licensed money transmitter serving customers since ${company.foundedYear}` },
  { icon: 'M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zm0 0v14', text: 'Setup, marketing, training, and ongoing support included' },
  { icon: 'M3 5h18v11H3zm5 15h8m-4-4v4', text: 'Simple system - no complex hardware required' },
  { icon: 'M4 5h16v11H9l-5 4z', text: 'Dedicated onboarding team and ongoing support' },
];

export default async function BecomeAnAgentPage() {

  const cmsForm = await getCmsForm(routes.becomeAgent.formSlug);
  const optionsFor = (name: string) => cmsForm?.fields.find((f) => f.name === name)?.options;
  const draftTimeoutMinutes = await getCmsSetting<number>(APPLICATION_KEYS.draftTimeoutMinutes, DEFAULT_DRAFT_TIMEOUT_MINUTES);

  return (
    <>
      <PageHero
        eyebrow="Agents & Partners"
        title="Become a World Direct Link Agent"
        subtitle="Partner with a licensed money transmitter. Earn commissions and serve your community."
      >
        <ButtonPrimary href="#apply">Start Your Application</ButtonPrimary>
      </PageHero>
      <ProofBar />

      <Section>
        <div className="grid items-start gap-10 lg:grid-cols-5">

          <div className="lg:col-span-3" id="apply">
            <h2>Agent Application</h2>
            <p className="copy mb-6 mt-2">
              Takes about 5 minutes. Our onboarding team will follow up within 2 business days.
            </p>
            <AgentApplicationForm
              draftTimeoutMinutes={draftTimeoutMinutes}
              businessTypeOptions={optionsFor('businessType')}
              howFoundOptions={optionsFor('howFound')}
            />
          </div>

          <div className="grid gap-5 lg:sticky lg:top-24 lg:col-span-2">
            <div className="card">
              <h3>Why partner with WDL?</h3>
              <ul className="icon-list mt-3">
                {BENEFITS.map(({ icon, text }) => (
                  <li key={text}>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icon} /></svg>
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="card">
              <h3>Built for local growth</h3>
              <ul className="checks checks-plain mt-3">
                {[
                  `A licensed money transmitter serving customers since ${company.foundedYear}`,
                  'Local service with global payout reach',
                  'Ongoing setup, marketing, and training support',
                  'No upfront investment or fees',
                ].map((item) => (
                  <li key={item}>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="card card-navy">
              <h3>Simple next steps</h3>
              <ol className="mt-3 grid gap-2">
                {['Tell us about your business', 'We connect with you', 'We help you get ready', 'Start serving customers'].map((step, i) => (
                  <li key={step} className="flex gap-2">
                    <span className="shrink-0 font-semibold text-white">{i + 1}.</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

        </div>
      </Section>
    </>
  );
}
