export type IncidentDetected = {
    vehicleId: string;
    detectedAt: string;
    reason?: string;
    type: string;
    severity: string;
    telemetry?: any;
};

export type IncidentCreatedPayload = {
    incidentId: string;
    vehicleId: string;
    type: string;
    severity: string;
    reason: string;
    createdAt: string;
};