import Joi from "joi";

export const bodySchema = Joi.object({
    vehicleId: Joi.string().required(),
    timestamp: Joi.string().isoDate().required(),
    latitude: Joi.number().optional(),
    longitude: Joi.number().optional(),
    speed: Joi.number().optional(),
    acceleration: Joi.number().optional(),
    heading: Joi.number().optional(),
    load: Joi.number().optional()
}).unknown(true);

export const validateBody = (body: any) => {
    return bodySchema.validate(body);
};