import { runRulesEngine } from "./rules-engine";
import { TelemetryDetail, Rule } from "../types";

describe("Rules Engine", () => {
  test("should detect overspeed incident when speed exceeds threshold", () => {
    const detail: TelemetryDetail = {
      vehicleId: "vehicle-123",
      timestamp: "2025-12-01T10:00:00Z",
      speed: 150,
      raw: { speed: 150 },
    };

    const rules: Rule[] = [
      {
        rule_id: "rule-1",
        rule_type: "overspeed",
        parameters: { threshold: 120 },
      },
    ];

    const incidents = runRulesEngine(detail, rules);

    expect(incidents).toHaveLength(1);
    expect(incidents[0]).toEqual({
      vehicleId: "vehicle-123",
      detectedAt: "2025-12-01T10:00:00Z",
      reason: "speed 150 > 120",
      type: "overspeed",
      severity: "medium",
      telemetry: { speed: 150 },
    });
  });

  test("should use default threshold of 120 when not specified", () => {
    const detail: TelemetryDetail = {
      vehicleId: "vehicle-456",
      timestamp: "2025-12-01T11:00:00Z",
      speed: 130,
      raw: {},
    };

    const rules: Rule[] = [
      {
        rule_id: "rule-2",
        rule_type: "overspeed",
        parameters: {},
      },
    ];

    const incidents = runRulesEngine(detail, rules);

    expect(incidents).toHaveLength(1);
    expect(incidents[0].reason).toBe("speed 130 > 120");
  });

  test("should not create incident when speed is below threshold", () => {
    const detail: TelemetryDetail = {
      vehicleId: "vehicle-789",
      timestamp: "2025-12-01T12:00:00Z",
      speed: 80,
      raw: {},
    };

    const rules: Rule[] = [
      {
        rule_id: "rule-3",
        rule_type: "overspeed",
        parameters: { threshold: 120 },
      },
    ];

    const incidents = runRulesEngine(detail, rules);

    expect(incidents).toHaveLength(0);
  });

  test("should detect impact incident when impact is true", () => {
    const detail: TelemetryDetail = {
      vehicleId: "vehicle-999",
      timestamp: "2025-12-01T13:00:00Z",
      raw: { impact: true },
    };

    const rules: Rule[] = [];

    const incidents = runRulesEngine(detail, rules);

    expect(incidents).toHaveLength(1);
    expect(incidents[0]).toEqual({
      vehicleId: "vehicle-999",
      detectedAt: "2025-12-01T13:00:00Z",
      reason: "impact_detected",
      type: "impact",
      severity: "high",
      telemetry: { impact: true },
    });
  });

  test("should detect both overspeed and impact incidents", () => {
    const detail: TelemetryDetail = {
      vehicleId: "vehicle-111",
      timestamp: "2025-12-01T14:00:00Z",
      speed: 140,
      raw: { speed: 140, impact: true },
    };

    const rules: Rule[] = [
      {
        rule_id: "rule-4",
        rule_type: "overspeed",
        parameters: { threshold: 100 },
      },
    ];

    const incidents = runRulesEngine(detail, rules);

    expect(incidents).toHaveLength(2);
    expect(incidents[0].type).toBe("overspeed");
    expect(incidents[1].type).toBe("impact");
  });

  test("should return null when rule type is not overspeed", () => {
    const detail: TelemetryDetail = {
      vehicleId: "vehicle-222",
      timestamp: "2025-12-01T15:00:00Z",
      speed: 150,
      raw: {},
    };

    const rules: Rule[] = [
      {
        rule_id: "rule-5",
        rule_type: "geofence",
        parameters: {},
      },
    ];

    const incidents = runRulesEngine(detail, rules);

    expect(incidents).toHaveLength(0);
  });

  test("should return null when speed is not a number", () => {
    const detail: TelemetryDetail = {
      vehicleId: "vehicle-333",
      timestamp: "2025-12-01T16:00:00Z",
      speed: undefined,
      raw: {},
    };

    const rules: Rule[] = [
      {
        rule_id: "rule-6",
        rule_type: "overspeed",
        parameters: { threshold: 120 },
      },
    ];

    const incidents = runRulesEngine(detail, rules);

    expect(incidents).toHaveLength(0);
  });

  test("should not detect impact when impact is false or missing", () => {
    const detail: TelemetryDetail = {
      vehicleId: "vehicle-444",
      timestamp: "2025-12-01T17:00:00Z",
      raw: { impact: false },
    };

    const rules: Rule[] = [];

    const incidents = runRulesEngine(detail, rules);

    expect(incidents).toHaveLength(0);
  });
});