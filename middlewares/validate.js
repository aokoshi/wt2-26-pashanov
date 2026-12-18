function getTodayDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isValidCalendarDate(str) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
  if (!match) return false;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function validateObject(input, schema) {
  const source = input && typeof input === 'object' ? input : {};
  const values = {};
  const errors = {};

  for (const [field, rule] of Object.entries(schema)) {
    const label = rule.label || field;
    const raw = source[field];

    if (rule.type === 'boolean') {
      if (raw === undefined || raw === null || raw === '') {
        if (rule.required) {
          errors[field] = `${label} is required`;
        } else {
          values[field] = 'default' in rule ? Boolean(rule.default) : false;
        }
        continue;
      }
      if (raw === true || raw === 'true' || raw === 'on' || raw === '1' || raw === 'yes') {
        values[field] = true;
      } else if (raw === false || raw === 'false' || raw === 'off' || raw === '0' || raw === 'no') {
        values[field] = false;
      } else {
        errors[field] = `${label} must be true or false`;
      }
      continue;
    }

    const rawStr = raw === undefined || raw === null ? '' : String(raw).trim();

    if (rawStr === '') {
      if (rule.required) {
        errors[field] = `${label} is required`;
      } else {
        values[field] = 'default' in rule ? rule.default : '';
      }
      continue;
    }

    if (typeof raw === 'object') {
      errors[field] = `${label} has an invalid format`;
      continue;
    }

    if (rule.type === 'string') {
      if (rule.min !== undefined && rawStr.length < rule.min) {
        errors[field] = `${label} must be at least ${rule.min} characters`;
        continue;
      }
      if (rule.max !== undefined && rawStr.length > rule.max) {
        errors[field] = `${label} must be at most ${rule.max} characters`;
        continue;
      }
      values[field] = rawStr;
    } else if (rule.type === 'integer') {
      if (!/^-?\d+$/.test(rawStr)) {
        errors[field] = `${label} must be a whole number`;
        continue;
      }
      const num = Number(rawStr);
      if (rule.min !== undefined && num < rule.min) {
        errors[field] = `${label} must be at least ${rule.min}`;
        continue;
      }
      if (rule.max !== undefined && num > rule.max) {
        errors[field] = `${label} must be at most ${rule.max}`;
        continue;
      }
      values[field] = num;
    } else if (rule.type === 'number') {
      if (!/^-?\d+(\.\d+)?$/.test(rawStr)) {
        errors[field] = `${label} must be a valid number`;
        continue;
      }
      const num = Number(rawStr);
      if (!Number.isFinite(num)) {
        errors[field] = `${label} must be a finite number`;
        continue;
      }
      if (rule.min !== undefined && num < rule.min) {
        errors[field] = `${label} must be at least ${rule.min}`;
        continue;
      }
      if (rule.max !== undefined && num > rule.max) {
        errors[field] = `${label} must be at most ${rule.max}`;
        continue;
      }
      values[field] = num;
    } else if (rule.type === 'enum') {
      if (!Array.isArray(rule.values) || !rule.values.includes(rawStr)) {
        errors[field] = `${label} must be one of: ${(rule.values || []).join(', ')}`;
        continue;
      }
      values[field] = rawStr;
    } else if (rule.type === 'date') {
      if (!isValidCalendarDate(rawStr)) {
        errors[field] = `${label} must be a valid date (YYYY-MM-DD)`;
        continue;
      }
      const maxDate = rule.max === 'today' ? getTodayDate() : rule.max;
      if (rule.min && rawStr < rule.min) {
        errors[field] = `${label} must not be before ${rule.min}`;
        continue;
      }
      if (maxDate && rawStr > maxDate) {
        errors[field] = rule.max === 'today'
          ? `${label} cannot be in the future`
          : `${label} must not be after ${maxDate}`;
        continue;
      }
      values[field] = rawStr;
    } else {
      values[field] = rawStr;
    }
  }

  return {
    ok: Object.keys(errors).length === 0,
    values,
    errors,
  };
}

function validate(schema) {
  return (req, res, next) => {
    const result = validateObject(req.body ?? {}, schema);
    if (!result.ok) {
      const err = new Error('Validation failed');
      err.status = 400;
      err.name = 'ValidationError';
      err.details = result.errors;
      return next(err);
    }
    req.validated = result.values;
    req.body = result.values;
    return next();
  };
}

validate.validateObject = validateObject;
module.exports = validate;