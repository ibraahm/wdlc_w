-- Pages the admin console controls: the ones made in its page builder, and a
-- row for each page built into the website's code once the console has changed
-- it (switched it off, retitled it, redesigned it).

CREATE TABLE "SitePage" (
    "id" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "builtInKey" TEXT,
    "title" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "publishAt" TIMESTAMP(3),
    "publishedAt" TIMESTAMP(3),
    "seoTitle" TEXT,
    "seoDescription" TEXT,
    "noindex" BOOLEAN NOT NULL DEFAULT false,
    "content" TEXT,
    "draft" TEXT,
    "updatedById" TEXT,
    "updatedByName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SitePage_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "SitePage_path_key" ON "SitePage"("path");
CREATE UNIQUE INDEX "SitePage_builtInKey_key" ON "SitePage"("builtInKey");
CREATE INDEX "SitePage_status_idx" ON "SitePage"("status");

CREATE TABLE "SitePageRevision" (
    "id" TEXT NOT NULL,
    "pageId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "authorId" TEXT,
    "authorName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SitePageRevision_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "SitePageRevision_pageId_createdAt_idx" ON "SitePageRevision"("pageId", "createdAt");

ALTER TABLE "SitePageRevision" ADD CONSTRAINT "SitePageRevision_pageId_fkey"
    FOREIGN KEY ("pageId") REFERENCES "SitePage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- The Trust & Safety page had its own on/off switch among the site settings
-- (feature.trustPage). Pages are now switched in one place, so a site that had
-- the page off keeps it off: the setting becomes the page's row, then goes.
INSERT INTO "SitePage" ("id", "path", "builtInKey", "title", "status", "updatedAt")
SELECT 'builtin_trust', '/us/trust', 'trust', 'Trust & Safety', 'DRAFT', CURRENT_TIMESTAMP
FROM "SiteSetting"
WHERE "key" = 'feature.trustPage' AND lower(replace("value", '"', '')) = 'false';

DELETE FROM "SiteSetting" WHERE "key" = 'feature.trustPage';
