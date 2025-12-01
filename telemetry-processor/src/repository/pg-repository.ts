import { Client as PgClient } from "pg";

const PG_CONNECTION = process.env.PG_CONNECTION!;

export const insertTelemetry = async (payload: any): Promise<void> => {
    if (!PG_CONNECTION) {
        throw new Error("PG_CONNECTION environment variable not set.");
    }

    const pg = new PgClient({ connectionString: PG_CONNECTION });
    await pg.connect();

    try {
        const insertText = `
            INSERT INTO telemetry (telemetry_id, vehicle_id, timestamp, latitude, longitude, speed, acceleration, heading, load)
            VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7, $8)
        `;

        const values = [
            payload.vehicleId,
            payload.timestamp,
            payload.latitude ?? null,
            payload.longitude ?? null,
            payload.speed ?? null,
            payload.acceleration ?? null,
            payload.heading ?? null,
            payload.load ?? null
        ];

        await pg.query(insertText, values);

    } catch (error) {
        console.error("Error inserting into PostgreSQL:", error);
        throw error;
    } finally {
        await pg.end();
    }
};