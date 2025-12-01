import { EventBridgeClient, PutEventsCommand, PutEventsRequestEntry } from "@aws-sdk/client-eventbridge";

const REGION = process.env.AWS_REGION || "us-east-1";
const EVENT_BUS = process.env.EVENT_BUS_NAME || "default";

const eb = new EventBridgeClient({ region: REGION });

export const publishProcessedEvent = async (payload: any): Promise<void> => {
    const detail = {
        vehicleId: payload.vehicleId,
        timestamp: payload.timestamp,
        speed: payload.speed,
        acceleration: payload.acceleration,
        raw: payload
    };

    const entry: PutEventsRequestEntry = {
        EventBusName: EVENT_BUS,
        Source: "ccds.telemetry",
        DetailType: "telemetry.processed",
        Detail: JSON.stringify(detail)
    };

    await eb.send(new PutEventsCommand({
        Entries: [entry]
    }));
};