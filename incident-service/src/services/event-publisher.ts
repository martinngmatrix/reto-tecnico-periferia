import { EventBridgeClient, PutEventsCommand } from "@aws-sdk/client-eventbridge";
import { IncidentCreatedPayload } from "../types";

const REGION = process.env.AWS_REGION || "us-east-1";
const EVENT_BUS = process.env.EVENT_BUS_NAME || "default";

const eb = new EventBridgeClient({ region: REGION });

export const publishIncidentCreated = async (payload: IncidentCreatedPayload): Promise<void> => {
    await eb.send(new PutEventsCommand({
        Entries: [{
            EventBusName: EVENT_BUS,
            Source: "ccds.incident",
            DetailType: "incident.created",
            Detail: JSON.stringify(payload)
        }]
    }));
};