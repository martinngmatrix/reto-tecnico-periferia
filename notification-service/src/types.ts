export type IncidentCreated = {
    incidentId: string;
    vehicleId: string;
    type: string;
    severity: string;
    reason?: string;
    createdAt: string;
};