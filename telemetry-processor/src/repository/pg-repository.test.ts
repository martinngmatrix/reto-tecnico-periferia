import { insertTelemetry } from "./pg-repository";

const mockConnect = jest.fn();
const mockQuery = jest.fn();
const mockEnd = jest.fn();

jest.mock("pg", () => ({
  Client: jest.fn(() => ({
    connect: mockConnect,
    query: mockQuery,
    end: mockEnd,
  })),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockConnect.mockResolvedValue(undefined);
  mockQuery.mockResolvedValue({ rows: [], rowCount: 1 });
  mockEnd.mockResolvedValue(undefined);
});

describe("PostgreSQL Repository", () => {
  test("should insert telemetry data successfully", async () => {
    const payload = {
      vehicleId: "vehicle-123",
      timestamp: "2025-12-01T10:00:00Z",
      latitude: -12.0464,
      longitude: -77.0428,
      speed: 65.5,
      acceleration: 2.3,
      heading: 180,
      load: 75.0,
    };

    await insertTelemetry(payload);

    expect(mockConnect).toHaveBeenCalledTimes(1);
    expect(mockQuery).toHaveBeenCalledTimes(1);
    expect(mockEnd).toHaveBeenCalledTimes(1);

    const [queryText, values] = mockQuery.mock.calls[0];
    expect(queryText).toContain("INSERT INTO telemetry");
    expect(values).toEqual([
      "vehicle-123",
      "2025-12-01T10:00:00Z",
      -12.0464,
      -77.0428,
      65.5,
      2.3,
      180,
      75.0,
    ]);
  });

  test("should handle null values for optional fields", async () => {
    const payload = {
      vehicleId: "vehicle-456",
      timestamp: "2025-12-01T11:00:00Z",
    };

    await insertTelemetry(payload);

    const [, values] = mockQuery.mock.calls[0];
    expect(values).toEqual([
      "vehicle-456",
      "2025-12-01T11:00:00Z",
      null,
      null,
      null,
      null,
      null,
      null,
    ]);
  });

  test("should log error and rethrow on query failure", async () => {
    const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation();
    mockQuery.mockRejectedValue(new Error("Query failed"));

    const payload = {
      vehicleId: "vehicle-123",
      timestamp: "2025-12-01T10:00:00Z",
    };

    await expect(insertTelemetry(payload)).rejects.toThrow("Query failed");

    expect(consoleErrorSpy).toHaveBeenCalledWith(
      "Error inserting into PostgreSQL:",
      expect.any(Error)
    );
    expect(mockEnd).toHaveBeenCalledTimes(1);

    consoleErrorSpy.mockRestore();
  });
});