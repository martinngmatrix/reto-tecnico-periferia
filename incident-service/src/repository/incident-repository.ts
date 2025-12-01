import { Client as PgClient } from "pg";
import { v4 as uuidv4 } from "uuid";
import { IncidentDetected } from "../types";

const PG_CONNECTION = process.env.PG_CONNECTION!;
if (!PG_CONNECTION) throw new Error("PG_CONNECTION not set");

const pg = new PgClient({ connectionString: PG_CONNECTION });
let connected = false;

async function ensurePgConnection() { 
    if (!connected) { 
        await pg.connect(); 
        connected = true; 
    } 
}

export const createIncident = async (detail: IncidentDetected): Promise<string> => {
    await ensurePgConnection();

    const incidentId = uuidv4();
    const insert = `
        INSERT INTO incident (incident_id, vehicle_id, rule_id, incident_type, severity, created_at, status)
        VALUES ($1, $2, NULL, $3, $4, NOW(), 'open')
    `;
    await pg.query(insert, [incidentId, detail.vehicleId, detail.type, detail.severity]);
    
    return incidentId;
};