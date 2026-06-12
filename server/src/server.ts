import 'dotenv/config';
import { app } from './app';

const PORT = Number(process.env.PORT) || 3001;

app.listen(PORT, () => {
  console.log(`[server] rodando em http://localhost:${PORT}`);
  console.log(`[server] ambiente: ${process.env.NODE_ENV || 'development'}`);
});
