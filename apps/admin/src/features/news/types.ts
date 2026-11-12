export type NewsPost = {
  id: string;
  title: string;
  slug: string;
  category: string; // NEWS | PRESS
  summary?: string;
  body: string;
  author?: string;
  imageUrl?: string;
  publishedAt?: string;
  status: string; // DRAFT | PUBLISHED
  createdAt: string;
  updatedAt: string;
};

export type NewsPostInput = {
  title: string;
  slug: string;
  category?: string;
  summary?: string;
  body?: string;
  author?: string;
  imageUrl?: string;
  status?: string;
  publishedAt?: string | null;
};
