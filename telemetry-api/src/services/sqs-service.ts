import { SQSClient, SendMessageCommand } from "@aws-sdk/client-sqs";

const REGION = process.env.AWS_REGION || "us-east-1";
const QUEUE_URL = process.env.SQS_QUEUE_URL;

if (!QUEUE_URL) {
    throw new Error("SQS_QUEUE_URL not set");
}

const sqs = new SQSClient({ region: REGION });

export const sendToSQS = async (messageBody: string) => {
    const command = new SendMessageCommand({
        QueueUrl: QUEUE_URL,
        MessageBody: messageBody,
    });
    await sqs.send(command);
};