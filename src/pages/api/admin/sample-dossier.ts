import type { NextApiRequest, NextApiResponse } from "next";
import { isAdminRequest } from "@/lib/routeGuards";
import { generateRedactedSamplePdf } from "@/lib/sampleDossierPdf";

export const config = {
  runtime: "nodejs",
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const authorized = await isAdminRequest(req);
  if (!authorized) {
    return res.status(403).json({ error: "Forbidden: Admin clearance required" });
  }

  try {
    const blob = await generateRedactedSamplePdf();
    const arrayBuffer = await blob.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Cache-Control", "no-store, max-age=0");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="BMR_Solutions_Sample_Dossier.pdf"'
    );
    return res.status(200).send(buffer);
  } catch (err) {
    console.error("Admin sample dossier generation failed:", err);
    return res.status(500).json({ error: "Failed to generate sample dossier PDF" });
  }
}
