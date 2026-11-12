import { Injectable } from '@nestjs/common';
import { SiteSettingsStore } from './site-settings.store';

export const BRAND_LOGO_KEY = 'brand.logo';
export const BRAND_ADDRESS_KEY = 'brand.address';

/** Decodes the payload of a `data:<type>;base64,<payload>` URL. */
export function dataUrlToBuffer(dataUrl: string): Buffer {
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

  /** The uploaded logo as stored: a PNG/JPEG data URL. */
  logoDataUrl(): Promise<string | null> {
    return this.settings.get<string>(BRAND_LOGO_KEY);
  }

  async logo(): Promise<Buffer | undefined> {
    const url = await this.logoDataUrl();
    return url ? dataUrlToBuffer(url) : undefined;
  }

  address(): Promise<string | null> {
    return this.settings.get<string>(BRAND_ADDRESS_KEY);
  }

  async load(): Promise<BrandAssetSet> {
    const [logo, address] = await Promise.all([this.logo(), this.address()]);
    return { logo, address };
  }
}
