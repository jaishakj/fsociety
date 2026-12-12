export const MIN_PASSWORD_LENGTH = 12;

export type ValidationRule = {
  id: string;
  label: string;
  met: boolean;
};

export function passwordValidationRules(password: string, confirmation: string): ValidationRule[] {
  return [
    {
      id: "length",
      label: `At least ${MIN_PASSWORD_LENGTH} characters`,
      met: password.length >= MIN_PASSWORD_LENGTH,
    },
    {
      id: "match",
      label: "Passwords match",
      met: confirmation.length > 0 && password === confirmation,
    },
  ];
}
