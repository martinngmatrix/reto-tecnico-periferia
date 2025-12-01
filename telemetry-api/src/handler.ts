import { APIGatewayProxyHandler } from "aws-lambda";
import { v4 as uuidv4 } from "uuid";
import { validateBody } from "../src/validators/validation";
import { sendToSQS } from "../src/services/sqs-service";

export const handler: APIGatewayProxyHandler = async (event) => {
    try {
        const body = JSON.parse(event.body || "{}");
        
        const { error, value } = validateBody(body);
        if (error) {
            return { statusCode: 400, body: JSON.stringify({ error: error.message }) };
        }

        const message = {
            messageId: uuidv4(),
            payload: value,
            receivedAt: new Date().toISOString()
        };

        await sendToSQS(JSON.stringify(message));

        return { 
            statusCode: 202, 
            body: JSON.stringify({ status: "accepted", messageId: message.messageId }) 
        };
    } catch (err) {
        console.error("ingest error", err);
        return { statusCode: 500, body: JSON.stringify({ error: "internal" }) };
    }
};