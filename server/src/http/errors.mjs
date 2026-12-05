// The one error shape of docs/api/README.md: { error: { code, message, fieldErrors, applicationIds } }.
export class ApiError extends Error {
  constructor(status, code, message, fieldErrors = {}, applicationIds = []) {
    super(message);
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.applicationIds = applicationIds;
  }

  toBody() {
    return {
      error: {
        code: this.code,
        message: this.message,
        fieldErrors: { ...this.fieldErrors },
        applicationIds: [...this.applicationIds],
      },
    };
  }
}

export const validationError = (
  fieldErrors,
  message = 'Check the highlighted fields.',
) => new ApiError(400, 'VALIDATION_FAILED', message, fieldErrors);

export const unauthenticated = () =>
  new ApiError(401, 'UNAUTHENTICATED', 'Sign in to continue.');

const roleMessages = {
  Executive: 'Executive access is required.',
  Applicant: 'Applicant access is required.',
  Interviewer: 'Interviewer access is required.',
};
export const forbidden = (role) =>
  new ApiError(
    403,
    'FORBIDDEN',
    roleMessages[role] ?? 'You do not have access.',
  );

export const notFound = (code, message) => new ApiError(404, code, message);
