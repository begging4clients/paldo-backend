import { ValidationError } from 'class-validator';
import { AppException } from '../exceptions/app.exception';

export function validationExceptionFactory(errors: ValidationError[]) {
  const fields: Record<string, string> = {};
  const walk = (list: ValidationError[], prefix = '') => {
    for (const e of list) {
      const key = prefix + e.property;
      if (e.constraints) fields[key] = Object.values(e.constraints)[0];
      if (e.children?.length) walk(e.children, `${key}.`);
    }
  };
  walk(errors);
  return new AppException(
    400,
    'VALIDATION_ERROR',
    'Please review the highlighted fields.',
    fields,
  );
}
