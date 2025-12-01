import { APIGatewayProxyEvent, Context } from "aws-lambda";
import { handler } from "./handler";
import { validateBody } from "../src/validators/validation";
import { sendToSQS } from "../src/services/sqs-service";

jest.mock("uuid", () => ({
  v4: jest.fn(() => "mock-uuid-1234"),
}));

jest.mock("../src/validators/validation");
jest.mock("../src/services/sqs-service");

const mockValidateBody = validateBody as jest.MockedFunction<typeof validateBody>;
const mockSendToSQS = sendToSQS as jest.MockedFunction<typeof sendToSQS>;

const createMockEvent = (body: string): APIGatewayProxyEvent => ({
  body,
  headers: {},
  multiValueHeaders: {},
  httpMethod: "POST",
  isBase64Encoded: false,
  path: "/ingest",
  pathParameters: null,
  queryStringParameters: null,
  multiValueQueryStringParameters: null,
  stageVariables: null,
  requestContext: {} as any,
  resource: "",
});

const mockContext: Context = {} as Context;

// Mock de Date.now para tener timestamps predecibles
const MOCK_DATE = "2025-12-01T10:00:00.000Z";

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(global, "Date").mockImplementation(() => ({
    toISOString: () => MOCK_DATE,
  } as any));
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("Ingest Handler Unit Tests", () => {
  describe("Success cases", () => {
    test("should process valid telemetry data and return 202", async () => {
      const validPayload = { deviceId: "device-123", temperature: 25.5 };
      const event = createMockEvent(JSON.stringify(validPayload));

      mockValidateBody.mockReturnValue({
        error: undefined,
        value: validPayload,
      } as any);

      mockSendToSQS.mockResolvedValue();

      const response = await handler(event, mockContext, jest.fn());

      expect(response?.statusCode).toBe(202);
      expect(JSON.parse(response?.body || "{}")).toEqual({
        status: "accepted",
        messageId: "mock-uuid-1234",
      });

      expect(mockValidateBody).toHaveBeenCalledWith(validPayload);
      expect(mockValidateBody).toHaveBeenCalledTimes(1);

      expect(mockSendToSQS).toHaveBeenCalledTimes(1);
      const sentMessage = JSON.parse(mockSendToSQS.mock.calls[0][0]);
      
      expect(sentMessage).toEqual({
        messageId: "mock-uuid-1234",
        payload: validPayload,
        receivedAt: MOCK_DATE,
      });
    });

    test("should handle empty body as empty object", async () => {
      const event = createMockEvent("");

      mockValidateBody.mockReturnValue({
        error: undefined,
        value: {},
      } as any);

      mockSendToSQS.mockResolvedValue();

      const response = await handler(event, mockContext, jest.fn());

      expect(response?.statusCode).toBe(202);
      expect(mockValidateBody).toHaveBeenCalledWith({});
    });
  });

  describe("Validation errors", () => {
    test("should return 400 when validation fails", async () => {
      const invalidPayload = { deviceId: 123 }; // deviceId debería ser string
      const event = createMockEvent(JSON.stringify(invalidPayload));

      mockValidateBody.mockReturnValue({
        error: { message: "deviceId must be a string" } as any,
        value: undefined,
      } as any);

      const response = await handler(event, mockContext, jest.fn());

      expect(response?.statusCode).toBe(400);
      expect(JSON.parse(response?.body || "{}")).toEqual({
        error: "deviceId must be a string",
      });

      expect(mockSendToSQS).not.toHaveBeenCalled();
    });

    test("should return 400 for missing required fields", async () => {
      const event = createMockEvent(JSON.stringify({}));

      mockValidateBody.mockReturnValue({
        error: { message: "deviceId is required" } as any,
        value: undefined,
      } as any);

      const response = await handler(event, mockContext, jest.fn());

      expect(response?.statusCode).toBe(400);
      expect(JSON.parse(response?.body || "{}")).toEqual({
        error: "deviceId is required",
      });
    });
  });

  describe("Error handling", () => {
    test("should return 500 when JSON parsing fails", async () => {
      const event = createMockEvent("invalid-json{");

      const response = await handler(event, mockContext, jest.fn());

      expect(response?.statusCode).toBe(500);
      expect(JSON.parse(response?.body || "{}")).toEqual({
        error: "internal",
      });

      expect(mockValidateBody).not.toHaveBeenCalled();
      expect(mockSendToSQS).not.toHaveBeenCalled();
    });

    test("should return 500 when SQS send fails", async () => {
      const validPayload = { deviceId: "device-123", temperature: 25.5 };
      const event = createMockEvent(JSON.stringify(validPayload));

      mockValidateBody.mockReturnValue({
        error: undefined,
        value: validPayload,
      } as any);

      mockSendToSQS.mockRejectedValue(new Error("SQS connection failed"));

      const response = await handler(event, mockContext, jest.fn());

      expect(response?.statusCode).toBe(500);
      expect(JSON.parse(response?.body || "{}")).toEqual({
        error: "internal",
      });
    });

    test("should log errors when exceptions occur", async () => {
      const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation();
      const event = createMockEvent("invalid-json");

      await handler(event, mockContext, jest.fn());

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        "ingest error",
        expect.any(Error)
      );

      consoleErrorSpy.mockRestore();
    });
  });

  describe("Message structure", () => {
    test("should include all required fields in SQS message", async () => {
      const payload = { 
        deviceId: "sensor-001", 
        temperature: 22.3,
        humidity: 65
      };
      const event = createMockEvent(JSON.stringify(payload));

      mockValidateBody.mockReturnValue({
        error: undefined,
        value: payload,
      } as any);

      mockSendToSQS.mockResolvedValue();

      await handler(event, mockContext, jest.fn());

      expect(mockSendToSQS).toHaveBeenCalledTimes(1);
      
      const sentMessage = JSON.parse(mockSendToSQS.mock.calls[0][0]);
      
      expect(sentMessage).toHaveProperty("messageId");
      expect(sentMessage).toHaveProperty("payload");
      expect(sentMessage).toHaveProperty("receivedAt");
      expect(typeof sentMessage.messageId).toBe("string");
      expect(sentMessage.payload).toEqual(payload);
      expect(sentMessage.receivedAt).toBe(MOCK_DATE);
    });
  });
});