import db from "@/db/drizzle";

export async function GET() {
    let results = await db.query.items.findMany();

    return Response.json({
        results: results,
    });
}
