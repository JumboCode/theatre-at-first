import db from "@/db/drizzle";
import { sortTags } from "@/lib/utils";

export async function GET() {
    let results = await db.query.items.findMany({
        columns: {
            tags: true,
        },
    });

    let allTags = sortTags([...new Set(results.flatMap((e) => e.tags))]);

    return Response.json({
        results: allTags,
    });
}
