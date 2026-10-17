'use client';

import { useEffect, useState } from 'react';

// Published figures on remittances, each shown with its source and year.
// Phrased as general context - not World Direct Link figures. When updating,
// use the latest edition of the named source and change the year with it.
const FACTS: { stat: string; text: string; source: string }[] = [
  {
    stat: '$685B',
    text: 'Migrants sent about $685 billion home to low- and middle-income countries in 2024 - more than those countries received in foreign direct investment and development aid combined.',
    source: 'World Bank, 2024',
  },
  {
    stat: '~800M',
    text: 'More than 200 million migrant workers send money home, supporting an estimated 800 million family members.',
    source: 'IFAD (UN), 2024',
  },
  {
    stat: '~75%',
    text: 'About three-quarters of the money families receive is spent on essentials: food, housing, school fees, and healthcare.',
    source: 'IFAD (UN), 2024',
  },
  {
    stat: 'June 16',
    text: 'The United Nations marks June 16 as the International Day of Family Remittances, recognizing the contribution migrants make to their families and communities.',
    source: 'UN General Assembly, 2018',
  },
  {
    stat: 'Half',
    text: 'Close to half of all remittances go to rural areas, where these funds are a vital lifeline for households with the fewest financial options.',
    source: 'IFAD (UN), 2024',
  },
  {
    stat: '$5B',
    text: 'Kenyans abroad sent about $5 billion home in 2025. Diaspora remittances have been Kenya’s largest source of foreign currency inflows since 2015.',
    source: 'Central Bank of Kenya, 2025',
  },
  {
    stat: '~22%',
    text: 'In Somalia, money sent home by the diaspora - about $2.7 billion - equaled roughly a fifth of the entire economy in 2024.',
    source: 'Central Bank of Somalia, 2024',
  },
  {
    stat: '2007',
    text: 'East Africa leads the world in mobile money: since Kenya’s M-Pesa launched in 2007, sending and receiving funds by phone has become the everyday way families get support.',
    source: 'Safaricom, 2007',
  },
  {
    stat: '$2.5B',
    text: 'Ugandans abroad sent about $2.5 billion home in 2025 - rivaling the country’s coffee exports as a source of foreign exchange.',
    source: 'Bank of Uganda, 2025',
  },
  {
    stat: '~8%',
    text: 'Sub-Saharan Africa remains the most expensive region in the world to send money to, with fees averaging close to 8% on a $200 transfer.',
    source: 'World Bank Remittance Prices Worldwide, 2025',
  },
];

export default function RemittanceFact() {
  const [i, setI] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % FACTS.length), 7000);
    return () => clearInterval(t);
  }, []);

  const fact = FACTS[i];

  return (
    <div
      aria-label="Did you know - about remittances"
      style={{
        position: 'relative',
        height: 'clamp(320px, 42vw, 520px)',
        borderRadius: 10,
        overflow: 'hidden',
        background: 'linear-gradient(135deg,#0B1F3A,#1a3a5c)',
        boxShadow: '0 30px 60px -24px rgba(11,31,58,.35)',
        color: '#fff',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: 'clamp(28px,4vw,48px)',
      }}
    >
      {/* subtle globe motif */}
      <div aria-hidden style={{ position: 'absolute', right: '-40px', top: '-40px', width: 220, height: 220, borderRadius: '50%', border: '1px solid rgba(201,168,76,.25)' }} />
      <div aria-hidden style={{ position: 'absolute', right: '10px', bottom: '-60px', width: 280, height: 280, borderRadius: '50%', border: '1px solid rgba(255,255,255,.06)' }} />

      <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.18em', textTransform: 'uppercase', color: '#C9A84C', margin: 0 }}>
        Did you know?
      </p>
      <p
        key={`stat-${i}`}
        style={{
          fontFamily: 'var(--display)',
          fontSize: 'clamp(2.6rem,6vw,4rem)',
          lineHeight: 1,
          margin: '18px 0 14px',
          color: '#fff',
          animation: 'wdlFactFade .6s ease',
        }}
      >
        {fact.stat}
      </p>
      <p
        key={`text-${i}`}
        style={{ fontSize: 'clamp(15px,1.6vw,18px)', lineHeight: 1.65, color: 'rgba(255,255,255,.85)', margin: 0, maxWidth: 460, animation: 'wdlFactFade .6s ease' }}
      >
        {fact.text}
      </p>

      <div style={{ display: 'flex', gap: 6, marginTop: 'clamp(20px,3vw,32px)' }}>
        {FACTS.map((_, n) => (
          <button
            key={n}
            type="button"
            aria-label={`Fact ${n + 1}`}
            onClick={() => setI(n)}
            style={{
              width: n === i ? 22 : 8,
              height: 8,
              borderRadius: 99,
              border: 0,
              cursor: 'pointer',
              background: n === i ? '#C9A84C' : 'rgba(255,255,255,.3)',
              transition: 'all .3s ease',
            }}
          />
        ))}
      </div>
      <p key={`src-${i}`} style={{ marginTop: 14, fontSize: 11, color: 'rgba(255,255,255,.55)' }}>Source: {fact.source}</p>

      <style>{`@keyframes wdlFactFade{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}`}</style>
    </div>
  );
}
