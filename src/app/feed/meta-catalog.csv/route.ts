import { NextResponse } from "next/server";
import { buildMetaCatalogCsv, getCatalogProducts } from "@/lib/catalog/products";

export const dynamic = "force-dynamic";

/** Feed katalog untuk Meta Commerce Manager (Sumber data > Feed data > URL terjadwal). */
export async function GET() {
  const csv = buildMetaCatalogCsv(await getCatalogProducts());
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
