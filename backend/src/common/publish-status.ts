import { enumOf } from './enum-of';

/** Editorial state shared by everything staff author and then release: news and forms. */
export const PUBLISH_STATUSES = ['DRAFT', 'PUBLISHED'] as const;
export const PUBLISH_STATUS = enumOf(PUBLISH_STATUSES);
