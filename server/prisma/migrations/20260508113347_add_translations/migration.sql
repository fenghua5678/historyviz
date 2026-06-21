-- CreateTable
CREATE TABLE "translations" (
    "id" SERIAL NOT NULL,
    "text_id" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "translations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "translations_text_id_key" ON "translations"("text_id");

-- AddForeignKey
ALTER TABLE "translations" ADD CONSTRAINT "translations_text_id_fkey" FOREIGN KEY ("text_id") REFERENCES "texts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
