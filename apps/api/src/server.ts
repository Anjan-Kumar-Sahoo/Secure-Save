import express from 'express';
import { connectDatabase } from './config/database';
import { getJwtSecret } from './config/jwt';
import apiApp from './app';

const app = express();

app.use(apiApp);

const PORT = process.env.PORT || 3000;

const startServer = async (): Promise<void> => {
  // Validate critical security secrets before binding to port
  getJwtSecret();

  await connectDatabase();
  app.listen(PORT, () => {
    console.log(`API server running on port ${PORT}`);
  });
};

if (process.env.NODE_ENV !== 'test') {
  startServer().catch(error => {
    console.error('Failed to start server:', error);
    process.exit(1);
  });
}

export { app, startServer };
export default app;