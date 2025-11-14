const Joi = require('joi');

const eventSchema = Joi.object({
  site_id: Joi.string().required(),
  event_type: Joi.string().required(),
  path: Joi.string().allow('').optional(),
  user_id: Joi.string().allow('').optional(),
  timestamp: Joi.string().isoDate().required(),
});

const validateEvent = (event) => {
  const { error, value } = eventSchema.validate(event);
  if (error) {
    return { valid: false, error: error.details[0].message };
  }
  return { valid: true, value };
};

module.exports = { validateEvent };
