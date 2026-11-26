-- AlterTable: konversi Vehicle.category dari enum VehicleCategory ke TEXT tanpa menghapus data
ALTER TABLE "Vehicle" ALTER COLUMN "category" TYPE TEXT USING "category"::TEXT;

-- DropEnum
DROP TYPE "VehicleCategory";
