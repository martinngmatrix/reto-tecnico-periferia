import { createIncident } from "./incident-repository";
import { IncidentDetected } from "../types";

let mockConnect: jest.Mock;
let mockQuery: jest.Mock;

jest.mock("pg", () => ({
  Client: jest.fn().mockImplementation(() => ({
    connect: (...args: any[]) => mockConnect(...args),
    query: (...args: any[]) => mockQuery(...args),
  })),
}));

jest.mock("uuid", () => ({
  v4: jest.fn(() => "mock-uuid-incident-123"),
}));

beforeEach(() => {
  mockConnect = jest.fn().mockResolvedValue(undefined);
  mockQuery = jest.fn().mockResolvedValue({ rows: [] });
});

describe("Incident Repository", () => {
  test("should create incident and return incident ID", async () => {
    const detail: IncidentDetected = {
      vehicleId: "vehicle-456",
      type: "overspeed",
      severity: "medium",
      detectedAt: "2025-12-01T10:00:00Z",
      reason: "speed 150 > 120",
      telemetry: { speed: 150 },
    };

    const incidentId = await createIncident(detail);

    expect(incidentId).toBe("mock-uuid-incident-123");
    expect(mockConnect).toHaveBeenCalledTimes(1);
    expect(mockQuery).toHaveBeenCalledTimes(1);

    const [queryText, values] = mockQuery.mock.calls[0];
    expect(queryText).toContain("INSERT INTO incident");
    expect(queryText).toContain("incident_id");
    expect(queryText).toContain("vehicle_id");
    expect(queryText).toContain("incident_type");
    expect(queryText).toContain("severity");
    expect(values).toEqual([
      "mock-uuid-incident-123",
      "vehicle-456",
      "overspeed",
      "medium",
    ]);
  });

  test("should handle query errors", async () => {
    mockQuery.mockRejectedValue(new Error("Database error"));

    const detail: IncidentDetected = {
      vehicleId: "vehicle-111",
      type: "overspeed",
      severity: "low",
      detectedAt: "2025-12-01T12:00:00Z",
      reason: "speed violation",
      telemetry: {},
    };

    await expect(createIncident(detail)).rejects.toThrow("Database error");
  });
});