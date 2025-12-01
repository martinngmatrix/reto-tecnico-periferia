import { TelemetryDetail, Rule, IncidentDetail } from "../types";

const evaluateOverspeed = (detail: TelemetryDetail, rule: Rule): IncidentDetail | null => {
    if (rule.rule_type !== "overspeed" || typeof detail.speed !== "number") {
        return null;
    }

    const threshold = rule.parameters.threshold ?? 120;
    
    if (detail.speed! > threshold) {
        return {
            vehicleId: detail.vehicleId,
            detectedAt: detail.timestamp,
            reason: `speed ${detail.speed} > ${threshold}`,
            type: "overspeed",
            severity: "medium",
            telemetry: detail.raw
        };
    }
    return null;
};

const evaluateDirectImpact = (detail: TelemetryDetail): IncidentDetail | null => {
    if (detail.raw?.impact === true) {
        return {
            vehicleId: detail.vehicleId,
            detectedAt: detail.timestamp,
            reason: 'impact_detected',
            type: 'impact',
            severity: 'high',
            telemetry: detail.raw
        };
    }
    return null;
};

export const runRulesEngine = (detail: TelemetryDetail, rules: Rule[]): IncidentDetail[] => {
    const incidents: IncidentDetail[] = [];

    for (const rule of rules) {
        let incident: IncidentDetail | null = null;
        
        if (rule.rule_type === "overspeed") {
            incident = evaluateOverspeed(detail, rule);
        }
        
        if (incident) {
            incidents.push(incident);
        }
    }

    const impactIncident = evaluateDirectImpact(detail);
    if (impactIncident) {
        incidents.push(impactIncident);
    }
    
    return incidents;
};