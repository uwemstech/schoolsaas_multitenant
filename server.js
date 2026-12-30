const express = require('express');
const cors = require('cors');
require('dotenv').config();

const sequelize = require('./config/database');
// import routes
const authRoutes = require('./routes/authRoutes');
const academicRoutes = require('./routes/academicRoutes');
const userProfileRoutes = require('./routes/userProfileRoutes');

// register all models b4 sequelize.sync()
require('./models/School');
require('./models/User');
require('./models/AcademicSession');
require('./models/Term');
require('./models/Subject');
require('./models/Staff');
require('./models/Student');

const app = express();

// global middleware
app.use(cors());
app.use(express.json());

// mount routes
app.use('/api/auth', authRoutes);
app.use('/api/academics', academicRoutes);
app.use('/api/profiles', userProfileRoutes);

app.get('/', (req, res) => {
  res.json({ message: 'Multi-Tenant School SaaS API is running...' });
});

const PORT = process.env.PORT || 3001;

// sync models then start the server
sequelize
  .sync({ alter: true }) // auto-creates/updates tables in dev
  .then(() => {
    console.log('✅ MySQL connected and tables synced.');
    app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
  })
  .catch((err) => {
    console.error('❌ Database connection failed:', err);
  });
