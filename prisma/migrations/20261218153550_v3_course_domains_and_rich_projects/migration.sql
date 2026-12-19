-- AlterTable
ALTER TABLE "GenerationLog" ADD COLUMN     "meta" JSONB;

-- AlterTable
ALTER TABLE "ProjectDetail" ADD COLUMN     "applications" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "expectedOutcome" TEXT,
ADD COLUMN     "frameworks" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "futureEnhancements" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "implementationApproach" TEXT,
ADD COLUMN     "objectives" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "proposedSolution" TEXT,
ADD COLUMN     "skills" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "tools" TEXT[] DEFAULT ARRAY[]::TEXT[],
ALTER COLUMN "keyFeatures" SET DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "ProjectIdea" ADD COLUMN     "category" TEXT,
ADD COLUMN     "languages" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "role" TEXT NOT NULL DEFAULT 'student';

-- CreateIndex
CREATE INDEX "ProjectIdea_courseId_difficulty_idx" ON "ProjectIdea"("courseId", "difficulty");
