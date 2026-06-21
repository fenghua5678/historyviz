-- AlterTable
ALTER TABLE "events" ADD COLUMN     "location" TEXT,
ADD COLUMN     "related_people" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "significance" TEXT;

-- AlterTable
ALTER TABLE "persons" ADD COLUMN     "birth_year" TEXT,
ADD COLUMN     "death_year" TEXT,
ADD COLUMN     "dynasty" TEXT,
ADD COLUMN     "location" TEXT,
ADD COLUMN     "office" TEXT,
ADD COLUMN     "origin" TEXT;
