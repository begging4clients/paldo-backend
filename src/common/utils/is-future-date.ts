import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';

// today's date in the Philippines (YYYY-MM-DD), same day the frontend uses
const today = () =>
  new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });

export function IsFutureDate(options?: ValidationOptions) {
  return (object: object, propertyName: string) => {
    registerDecorator({
      name: 'isFutureDate',
      target: object.constructor,
      propertyName,
      options: { message: 'Pick a date after today.', ...options },
      validator: {
        validate: (value: unknown) =>
          typeof value === 'string' && value.slice(0, 10) > today(),
        defaultMessage: (args?: ValidationArguments) =>
          `${args?.property} must be after today.`,
      },
    });
  };
}
