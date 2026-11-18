export default function errorHandler(error, req, res, next) {
  let status = error.statusCode || 500;
  let message = error.message || 'Something went wrong.';

  if (error.name === 'ValidationError') {
    status = 400;
    message = Object.values(error.errors).map((item) => item.message).join(', ');
  } else if (error.code === 11000) {
    status = 409;
    message = `${Object.keys(error.keyValue || {})[0] || 'Value'} already exists.`;
  } else if (error.name === 'CastError') {
    status = 400;
    message = 'Invalid id or value.';
  }

  if (status >= 500) console.error(error);
  res.status(status).json({ success: false, message });
}
