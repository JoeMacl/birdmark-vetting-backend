"use server";

import { getDatabaseConnection } from "../libraries/database";

export const getVettingRecords = async () => {
  const db = await getDatabaseConnection();

  if (!db) {
    throw new Error("Database connection failed.");
  }

  try {
    const [rows] = await db.query(`
      
    SELECT ID, speciesName, btoCode, image1, image2, image3, remarks, recordDate, latitude, longitude FROM lf_flagdata_bm WHERE (image1 IS NOT NULL OR image2 IS NOT NULL OR image3 IS NOT NULL) AND vetted = 0 AND remarks IS NOT NULL ORDER BY recordDate DESC;`);
    return rows as {
      ID: number;
      speciesName: string;
      btoCode: string;
      image1: string;
      image2: string | null;
      image3: string | null;
      remarks: string | null;
      recordDate: string | null;
      latitude: number | null;
      longitude: number | null;
    }[];
  } catch (error) {
    console.error("Error fetching vetting records:", error);
    return [];
  }
};
