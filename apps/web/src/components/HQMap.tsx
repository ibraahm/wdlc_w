import { company } from '@/lib/company';

// Google's keyless `output=embed` map: free, no API key required.
export default function HQMap() {
  const { line1, city, state, zip } = company.address;
  const label = `${company.shortName} Corporate Headquarters - ${line1.split(',')[0]}, ${city}, ${state}`;
  const q = encodeURIComponent(`${line1}, ${city}, ${state} ${zip}`);
  const src = `https://www.google.com/maps?q=${q}&output=embed`;
  const fullLink = `https://www.google.com/maps/search/?api=1&query=${q}`;

  return (
    <div className="map-frame">
      <iframe
        title={label}
        src={src}
        width="100%"
        height={340}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
        aria-label={label}
      />
      <a
        href={fullLink}
        target="_blank"
        rel="noopener noreferrer"
        className="map-link"
      >
        View larger map ↗
      </a>
    </div>
  );
}
