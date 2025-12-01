import { SQSEvent, SQSHandler } from "aws-lambda";
import { insertTelemetry } from "../src/repository/pg-repository";
import { publishProcessedEvent } from "../src/services/event-publisher";

export const handler: SQSHandler = async (event: SQSEvent) => {

    const promises = event.Records.map(async (record) => {
        try {
            const body = JSON.parse(record.body);
            const payload = body.payload;

            await insertTelemetry(payload);
            await publishProcessedEvent(payload);
        } catch (err) {
            console.error("Error processing SQS record:", record.messageId, err);
            throw err; 
        }
    });

    await Promise.all(promises);
};