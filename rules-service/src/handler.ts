import { EventBridgeEvent, Handler } from "aws-lambda";
import { TelemetryDetail } from "./types";
import { getActiveRules } from "../src/repository/db-repository";
import { publishIncident } from "../src/services/event-publisher";
import { runRulesEngine } from "../src/rules/rules-engine";

export const handler: Handler = async (event: EventBridgeEvent<"telemetry.processed", TelemetryDetail>) => {
    const detail = event.detail;

    try {
        const activeRules = await getActiveRules();
        const incidents = runRulesEngine(detail, activeRules);
        const publishPromises = incidents.map(incident => publishIncident(incident));
        await Promise.all(publishPromises);
        
    } catch (err) {
        console.error("rules-engine orchestration error", err);
        throw err;
    }
};