import { Client as PgClient } from "pg";
import { Rule } from "../types";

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

export const getActiveRules = async (): Promise<Rule[]> => {
    await ensurePgConnection();
    
    const res = await pg.query(
        `SELECT rule_id, rule_type, parameters FROM owner_rule WHERE status='active'`
    );

    return res.rows.map(row => ({
        rule_id: row.rule_id,
        rule_type: row.rule_type,
        parameters: row.parameters || {}
    }));
};