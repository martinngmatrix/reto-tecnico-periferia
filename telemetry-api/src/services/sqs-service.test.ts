import { SendMessageCommand } from "@aws-sdk/client-sqs";
import { sendToSQS } from "./sqs-service";

let mockSQSSend: jest.Mock;

jest.mock("@aws-sdk/client-sqs", () => ({
  SQSClient: jest.fn(() => ({
    send: (...args: any[]) => mockSQSSend(...args),
  })),
  SendMessageCommand: jest.requireActual("@aws-sdk/client-sqs").SendMessageCommand,
}));

const MOCK_QUEUE_URL = "https://sqs.us-east-1.amazonaws.com/12345/test-queue";
const MOCK_REGION = "us-east-1";

beforeEach(() => {
  mockSQSSend = jest.fn().mockResolvedValue({});
  
  process.env.SQS_QUEUE_URL = MOCK_QUEUE_URL;
  process.env.AWS_REGION = MOCK_REGION;
});

afterAll(() => {
  delete process.env.SQS_QUEUE_URL;
  delete process.env.AWS_REGION;
});

describe('SQS Service Unit Tests', () => {
  test('should send the message body to SQS with correct parameters', async () => {
    const testMessage = JSON.stringify({ event: 'telemetry_data', value: 100 });

    await sendToSQS(testMessage);

    expect(mockSQSSend).toHaveBeenCalledTimes(1);

    const sentCommand = mockSQSSend.mock.calls[0][0];
    expect(sentCommand).toBeInstanceOf(SendMessageCommand);

    expect(sentCommand.input).toEqual({
      QueueUrl: MOCK_QUEUE_URL,
      MessageBody: testMessage,
    });
  });
});