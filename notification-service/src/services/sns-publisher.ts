import { SNSClient, PublishCommand } from "@aws-sdk/client-sns";
import { IncidentCreated } from "../types";

const REGION = process.env.AWS_REGION || "us-east-1";
const SNS_TOPIC = process.env.SNS_TOPIC_ARN;

if (!SNS_TOPIC) {
    throw new Error("SNS_TOPIC_ARN not set");
}

const sns = new SNSClient({ region: REGION });

export const publishNotification = async (incident: IncidentCreated): Promise<void> => {
    const subject = `INCIDENTE DETECTADO: ${incident.type} (${incident.severity}) en vehículo ${incident.vehicleId}`;
    
    const message = {
        incidentId: incident.incidentId,
        vehicleId: incident.vehicleId,
        type: incident.type,
        severity: incident.severity,
        reason: incident.reason ?? "N/A",
        createdAt: incident.createdAt
    };

    await sns.send(new PublishCommand({
        TopicArn: SNS_TOPIC,
        Message: JSON.stringify(message),
        Subject: subject
    }));
};