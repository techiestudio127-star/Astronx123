import { NextRequest, NextResponse } from "next/server";
import { currentFarmer } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const farmer = await currentFarmer(req);
    if (!farmer) {
      return NextResponse.json({ farmer: null });
    }
    return NextResponse.json({
      farmer: {
        id: farmer.id,
        name: farmer.name,
        phone: farmer.phone,
        language: farmer.language,
      },
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
