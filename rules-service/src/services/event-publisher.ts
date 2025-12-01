import { EventBridgeClient, PutEventsCommand } from "@aws-sdk/client-eventbridge";
import { IncidentDetail } from "../types";

const REGION = process.env.AWS_REGION || "us-east-1";
const EVENT_BUS = process.env.EVENT_BUS_NAME || "default";

const eb = new EventBridgeClient({ region: REGION });

export const publishIncident = async (incident: IncidentDetail): Promise<void> => {
    await eb.send(new PutEventsCommand({
        Entries: [{
            EventBusName: EVENT_BUS,
            Source: "ccds.rules",
            DetailType: "incident.detected",
            Detail: JSON.stringify(incident)
        }]
    }));
};