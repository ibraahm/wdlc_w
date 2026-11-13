import { Injectable } from '@nestjs/common';
import { SiteSettingsStore } from './site-settings.store';

const BRAND_LOGO_KEY = 'brand.logo';
const BRAND_ADDRESS_KEY = 'brand.address';

/** Decodes the payload of a `data:<type>;base64,<payload>` URL. */
function dataUrlToBuffer(dataUrl: string): Buffer {
  const comma = dataUrl.indexOf(',');
  return Buffer.from(comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl, 'base64');
}

export interface BrandAssetSet {
  logo?: Buffer;
  address: string | null;
}

/** The company logo and address line that head every generated PDF. */
@Injectable()
export class BrandAssets {
  constructor(private settings: SiteSettingsStore) {}

  /** The logo is stored as uploaded: a PNG/JPEG data URL. */
  async load(): Promise<BrandAssetSet> {
    const [logoDataUrl, address] = await Promise.all([
      this.settings.get<string>(BRAND_LOGO_KEY),
      this.settings.get<string>(BRAND_ADDRESS_KEY),
    ]);
    return { logo: logoDataUrl ? dataUrlToBuffer(logoDataUrl) : undefined, address };
  }
}
