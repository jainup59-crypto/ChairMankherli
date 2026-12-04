/** Local / VPS par chalane ke liye:  npm run dev  ya  npm start */
let app;
try {
  app = require('./app');
} catch (e) {
  console.error('✖', e.message);
  process.exit(1);
}
const { connectDB } = require('./config/db');

const PORT = Number(process.env.PORT || 5000);
connectDB()
  .then(() => app.listen(PORT, () => console.log(`✔ API chal raha hai: http://localhost:${PORT}`)))
  .catch((e) => {
    console.error('✖ MongoDB se connect nahi ho paya:', e.message);
    process.exit(1);
  });
