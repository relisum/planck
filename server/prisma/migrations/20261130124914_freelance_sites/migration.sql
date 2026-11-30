-- CreateTable
CREATE TABLE "sites" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "board_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "city" TEXT NOT NULL DEFAULT '',
    "niche" TEXT NOT NULL DEFAULT '',
    "stage" TEXT NOT NULL DEFAULT 'collect',
    "status" TEXT NOT NULL DEFAULT 'active',
    "price" INTEGER,
    "closed_at" DATETIME,
    "brief" TEXT NOT NULL DEFAULT '',
    "notes" TEXT NOT NULL DEFAULT '',
    "yandex_url" TEXT NOT NULL DEFAULT '',
    "gis_url" TEXT NOT NULL DEFAULT '',
    "old_url" TEXT NOT NULL DEFAULT '',
    "draft_url" TEXT NOT NULL DEFAULT '',
    "prod_url" TEXT NOT NULL DEFAULT '',
    "order" REAL NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    "deleted_at" DATETIME,
    CONSTRAINT "sites_board_id_fkey" FOREIGN KEY ("board_id") REFERENCES "boards" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "site_events" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "site_id" TEXT NOT NULL,
    "at" DATETIME NOT NULL,
    "title" TEXT NOT NULL DEFAULT '',
    "done" BOOLEAN NOT NULL DEFAULT false,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" DATETIME,
    CONSTRAINT "site_events_site_id_fkey" FOREIGN KEY ("site_id") REFERENCES "sites" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "site_items" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "site_id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "done" BOOLEAN NOT NULL DEFAULT false,
    "order" REAL NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" DATETIME,
    CONSTRAINT "site_items_site_id_fkey" FOREIGN KEY ("site_id") REFERENCES "sites" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- AlterTable: аддитивно, без пересоздания boards — существующие доски получают kind = 'board'
ALTER TABLE "boards" ADD COLUMN "kind" TEXT NOT NULL DEFAULT 'board';

-- CreateIndex
CREATE INDEX "sites_board_id_idx" ON "sites"("board_id");

-- CreateIndex
CREATE INDEX "site_events_site_id_idx" ON "site_events"("site_id");

-- CreateIndex
CREATE INDEX "site_items_site_id_idx" ON "site_items"("site_id");
