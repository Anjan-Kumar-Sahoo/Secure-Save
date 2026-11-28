import dotenv from 'dotenv';

dotenv.config();

/**
 * Returns the validated JWT Secret.
 * Throws an explicit error if missing or if attempting to run with an insecure default in production.
 */
export const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.trim() === '' || secret === 'default-secret') {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('FATAL: JWT_SECRET environment variable is missing or insecure. Refusing to run in production.');
    }
    // In test environment, if not explicitly provided, provide a fixed secure test secret
    if (process.env.NODE_ENV === 'test') {
      return 'test-suite-secure-jwt-secret-key-32-chars-minimum';
    }
    // In dev, if completely unset, throw to require configuration
    if (!secret || secret.trim() === '') {
      throw new Error('JWT_SECRET environment variable is required.');
    }
  }
  return secret;
};
