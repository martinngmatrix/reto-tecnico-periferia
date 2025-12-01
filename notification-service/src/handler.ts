import { EventBridgeEvent, Handler } from "aws-lambda";
import { IncidentCreated } from "./types";
import { publishNotification } from "../src/services/sns-publisher";

export const handler: Handler = async (event: EventBridgeEvent<"incident.created", IncidentCreated>) => {
    const detail = event.detail;

    try {
        await publishNotification(detail);
    } catch (err) {
        console.error("sns-notifier error", err);
        throw err;
    }
};