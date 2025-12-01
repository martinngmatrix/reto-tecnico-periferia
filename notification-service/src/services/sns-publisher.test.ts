import { PublishCommand } from "@aws-sdk/client-sns";
import { publishNotification } from "./sns-publisher";
import { IncidentCreated } from "../types";

let mockSNSSend: jest.Mock;

jest.mock("@aws-sdk/client-sns", () => ({
  SNSClient: jest.fn().mockImplementation(() => ({
    send: (...args: any[]) => mockSNSSend(...args),
  })),
  PublishCommand: jest.requireActual("@aws-sdk/client-sns").PublishCommand,
}));

beforeEach(() => {
  mockSNSSend = jest.fn().mockResolvedValue({});
});

describe("SNS Publisher", () => {
  test("should publish notification with all incident details", async () => {
    const incident: IncidentCreated = {
      incidentId: "inc-123",
      vehicleId: "vehicle-456",
      type: "overspeed",
      severity: "medium",
      reason: "speed 150 > 120",
      createdAt: "2025-12-01T10:00:00Z",
    };

    await publishNotification(incident);

    expect(mockSNSSend).toHaveBeenCalledTimes(1);

    const sentCommand = mockSNSSend.mock.calls[0][0];
    expect(sentCommand).toBeInstanceOf(PublishCommand);

    expect(sentCommand.input.TopicArn).toBe(process.env.SNS_TOPIC_ARN);
    expect(sentCommand.input.Subject).toBe(
      "INCIDENTE DETECTADO: overspeed (medium) en vehículo vehicle-456"
    );

    const message = JSON.parse(sentCommand.input.Message);
    expect(message).toEqual({
      incidentId: "inc-123",
      vehicleId: "vehicle-456",
      type: "overspeed",
      severity: "medium",
      reason: "speed 150 > 120",
      createdAt: "2025-12-01T10:00:00Z",
    });
  });

  test("should use N/A when reason is undefined", async () => {
    const incident: IncidentCreated = {
      incidentId: "inc-789",
      vehicleId: "vehicle-999",
      type: "impact",
      severity: "high",
      reason: undefined,
      createdAt: "2025-12-01T11:00:00Z",
    };

    await publishNotification(incident);

    const sentCommand = mockSNSSend.mock.calls[0][0];
    const message = JSON.parse(sentCommand.input.Message);

    expect(message.reason).toBe("N/A");
  });

  test("should handle SNS errors", async () => {
    mockSNSSend.mockRejectedValue(new Error("SNS publish failed"));

    const incident: IncidentCreated = {
      incidentId: "inc-111",
      vehicleId: "vehicle-222",
      type: "overspeed",
      severity: "low",
      createdAt: "2025-12-01T12:00:00Z",
    };

    await expect(publishNotification(incident)).rejects.toThrow(
      "SNS publish failed"
    );
  });
});