import express, { type Request, type Response } from 'express';
import cors from 'cors';
import responseTime from 'response-time';
import cookieParser from 'cookie-parser';
import {
  httpRequestsTotal,
  httpRequestDuration,
  register,
  startMetricsCollection,
} from './utils/cpu_metrics';
import AuthRouter from './routes/AuthRouter';

const app = express();
app.use(cookieParser());
app.use(express.json());
const JWT_SECRET = process.env.JWT_SECRET;

app.use('/api/auth', AuthRouter);

app.use(cors())

app.use(
  responseTime(
    (
      req: Request,
      res: Response,
      time: number
    ) => {
      const route =
        req.route?.path ??
        req.path ??
        req.originalUrl ??
        'unknown';

      const method =
        req.method ?? 'UNKNOWN';

      const status =
        res.statusCode?.toString() ?? '000';

      // Request duration histogram
      httpRequestDuration
        .labels(method, route, status)
        .observe(time);

      // Total request counter
      httpRequestsTotal
        .labels(method, route, status)
        .inc();
    }
  )
);

startMetricsCollection();

app.get(
  '/metrics',
  async (req: Request, res: Response) => {
    res.set(
      'Content-Type',
      register.contentType
    );

    res.end(await register.metrics());
  }
);



app.get('/', (req: Request, res: Response) => {
  res.json({
    message: 'Backend running',
  });
});

app.get(
  '/health',
  (req: Request, res: Response) => {
    res.json({
      status: 'ok',
    });
  }
);



const PORT: number = parseInt(
  process.env.PORT ?? '25000'
);

app.listen(
  PORT,
  '0.0.0.0',
  () => {
    console.log(
      `Server is running on port ${PORT}`
    );
  }
);