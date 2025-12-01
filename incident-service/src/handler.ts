import { EventBridgeEvent, Handler } from "aws-lambda";
import { IncidentDetected, IncidentCreatedPayload } from "./types";
import { createIncident } from "../src/repository/incident-repository";
import { publishIncidentCreated } from "../src/services/event-publisher";

export const handler: Handler = async (event: EventBridgeEvent<"incident.detected", IncidentDetected>) => {
    const detail = event.detail;

    try {
        const incidentId = await createIncident(detail);

        const createdPayload: IncidentCreatedPayload = {
            incidentId,
            vehicleId: detail.vehicleId,
            type: detail.type,
            severity: detail.severity,
            reason: detail.reason ?? "",
            createdAt: new Date().toISOString()
        };

        await publishIncidentCreated(createdPayload);

    } catch (err) {
        console.error("incident-service error", err);
        throw err;
    }
};