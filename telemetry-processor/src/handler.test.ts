import { SQSEvent, SQSRecord, Context } from "aws-lambda";
import { handler } from "./handler";
import { insertTelemetry } from "../src/repository/pg-repository";
import { publishProcessedEvent } from "../src/services/event-publisher";

jest.mock("../src/repository/pg-repository");
jest.mock("../src/services/event-publisher");

const mockInsertTelemetry = insertTelemetry as jest.MockedFunction<typeof insertTelemetry>;
const mockPublishProcessedEvent = publishProcessedEvent as jest.MockedFunction<typeof publishProcessedEvent>;

const createMockSQSRecord = (body: string, messageId: string = "msg-123"): SQSRecord => ({
  messageId,
  receiptHandle: "receipt-handle",
  body,
  attributes: {} as any,
  messageAttributes: {},
  md5OfBody: "md5",
  eventSource: "aws:sqs",
  eventSourceARN: "arn:aws:sqs:us-east-1:123456789:queue",
  awsRegion: "us-east-1",
});

const mockContext: Context = {} as Context;

beforeEach(() => {
  jest.clearAllMocks();
  mockInsertTelemetry.mockResolvedValue();
  mockPublishProcessedEvent.mockResolvedValue();
});

describe("Event Publisher Handler", () => {
  test("should process SQS record successfully", async () => {
    const payload = {
      vehicleId: "vehicle-123",
      timestamp: "2025-12-01T10:00:00Z",
      speed: 65.5,
    };

    const sqsEvent: SQSEvent = {
      Records: [
        createMockSQSRecord(JSON.stringify({ payload })),
      ],
    };

    await handler(sqsEvent, mockContext, jest.fn());

    expect(mockInsertTelemetry).toHaveBeenCalledWith(payload);
    expect(mockPublishProcessedEvent).toHaveBeenCalledWith(payload);
  });

  test("should process multiple records", async () => {
    const payload1 = { vehicleId: "v1", timestamp: "2025-12-01T10:00:00Z" };
    const payload2 = { vehicleId: "v2", timestamp: "2025-12-01T11:00:00Z" };

    const sqsEvent: SQSEvent = {
      Records: [
        createMockSQSRecord(JSON.stringify({ payload: payload1 }), "msg-1"),
        createMockSQSRecord(JSON.stringify({ payload: payload2 }), "msg-2"),
      ],
    };

    await handler(sqsEvent, mockContext, jest.fn());

    expect(mockInsertTelemetry).toHaveBeenCalledTimes(2);
    expect(mockPublishProcessedEvent).toHaveBeenCalledTimes(2);
  });

  test("should log error and rethrow on processing failure", async () => {
    const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation();
    mockInsertTelemetry.mockRejectedValue(new Error("DB error"));

    const payload = { vehicleId: "v1", timestamp: "2025-12-01T10:00:00Z" };
    const sqsEvent: SQSEvent = {
      Records: [createMockSQSRecord(JSON.stringify({ payload }), "msg-456")],
    };

    await expect(handler(sqsEvent, mockContext, jest.fn())).rejects.toThrow("DB error");

    expect(consoleErrorSpy).toHaveBeenCalledWith(
      "Error processing SQS record:",
      "msg-456",
      expect.any(Error)
    );

    consoleErrorSpy.mockRestore();
  });
});