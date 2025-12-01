import { getActiveRules } from "./db-repository";

let mockConnect: jest.Mock;
let mockQuery: jest.Mock;

jest.mock("pg", () => ({
  Client: jest.fn().mockImplementation(() => ({
    connect: (...args: any[]) => mockConnect(...args),
    query: (...args: any[]) => mockQuery(...args),
  })),
}));

beforeEach(() => {
  mockConnect = jest.fn().mockResolvedValue(undefined);
  mockQuery = jest.fn().mockResolvedValue({ rows: [] });
});

describe("Database Repository", () => {
  test("should get active rules successfully", async () => {
    mockQuery.mockResolvedValue({
      rows: [
        {
          rule_id: "rule-1",
          rule_type: "speed_limit",
          parameters: { max_speed: 80 },
        },
        {
          rule_id: "rule-2",
          rule_type: "geofence",
          parameters: { zone: "downtown" },
        },
      ],
    });

    const rules = await getActiveRules();

    expect(mockConnect).toHaveBeenCalledTimes(1);
    expect(mockQuery).toHaveBeenCalledWith(
      `SELECT rule_id, rule_type, parameters FROM owner_rule WHERE status='active'`
    );
    expect(rules).toEqual([
      {
        rule_id: "rule-1",
        rule_type: "speed_limit",
        parameters: { max_speed: 80 },
      },
      {
        rule_id: "rule-2",
        rule_type: "geofence",
        parameters: { zone: "downtown" },
      },
    ]);
  });

  test("should handle null parameters as empty object", async () => {
    mockQuery.mockResolvedValue({
      rows: [
        {
          rule_id: "rule-3",
          rule_type: "maintenance",
          parameters: null,
        },
      ],
    });

    const rules = await getActiveRules();

    expect(rules).toEqual([
      {
        rule_id: "rule-3",
        rule_type: "maintenance",
        parameters: {},
      },
    ]);
  });
});