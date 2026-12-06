// One error handler for the whole app. Answers use the shared error shape and never include a stack trace.
import { ApiError } from '../http/errors.mjs';

export function notFoundHandler(req, res) {
  res
    .status(404)
    .json(
      new ApiError(
        404,
        'NOT_FOUND',
        'No API endpoint matches this path.',
      ).toBody(),
    );
}

export function errorHandler(error, req, res, next) {
  // A response that has already started cannot be replaced; let Express close it.
  if (res.headersSent) return next(error);
  let apiError = error;
  if (!(error instanceof ApiError)) {
    if (error.type === 'entity.parse.failed') {
      apiError = new ApiError(
        400,
        'VALIDATION_FAILED',
        'The request body is not valid JSON.',
      );
    } else if (error.type === 'entity.too.large') {
      apiError = new ApiError(
        413,
        'PAYLOAD_TOO_LARGE',
        'The request body is too large.',
      );
    } else if (error.code === 'LIMIT_FILE_SIZE') {
      apiError = new ApiError(
        413,
        'PAYLOAD_TOO_LARGE',
        'The CV must be at most 5 MB.',
        {
          cv: 'The CV must be at most 5 MB.',
        },
      );
    } else if (error.name === 'MulterError') {
      apiError = new ApiError(
        400,
        'VALIDATION_FAILED',
        'Check the uploaded fields.',
        {
          [error.field ?? 'body']: 'This upload field is not accepted.',
        },
      );
    } else {
      console.error(error);
      apiError = new ApiError(
        500,
        'INTERNAL_ERROR',
        'The server could not handle this request.',
      );
    }
  }
  res.status(apiError.status).json(apiError.toBody());
}
