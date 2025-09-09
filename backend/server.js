require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const taskRoutes = require('./routes/tasks');
const userRoutes = require('./routes/user');

// --- THE FIX IS HERE ---
// Create the Express app instance *before* using it.
const app = express();

// Middleware
const corsOptions = {
  origin: 'http://127.0.0.1:5500', 
  optionsSuccessStatus: 200 
};
app.use(cors(corsOptions));
app.use(express.json());

// Routes
app.use('/api/tasks', taskRoutes);
app.use('/api/user', userRoutes);


// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    // Listen for requests
    const port = process.env.PORT || 5001;
    app.listen(port, () => {
      console.log(`Connected to DB & server listening on port ${port}`);
    });
  })
  .catch((error) => {
    console.log(error);
  });
