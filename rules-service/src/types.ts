export type TelemetryDetail = {
    vehicleId: string;
    timestamp: string;
    speed?: number;
    acceleration?: number;
    raw?: any;
};

export type Rule = {
    rule_id: string;
    rule_type: string;
    parameters: { [key: string]: any };
};

export type IncidentDetail = {
    vehicleId: string;
    detectedAt: string;
    reason: string;
    type: string;
    severity: 'low' | 'medium' | 'high';
    telemetry: any;
};