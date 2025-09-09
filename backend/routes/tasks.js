const express = require('express');
const { getTasks, getTask, createTask, deleteTask, updateTask, updateSubTask } = require('../controllers/taskController');
const requireAuth = require('../middleware/requireAuth'); // Import the auth middleware

const router = express.Router();

router.use(requireAuth);

// GET all tasks
router.get('/', getTasks);

// GET a single task by ID
router.get('/:id', getTask);

// POST a new task
router.post('/', createTask);

// DELETE a task by ID
router.delete('/:id', deleteTask);

// PUT (update) a task by ID
router.put('/:id', updateTask);

// PATCH (update) a subtask by Task ID and SubTask ID
router.patch('/:id/subtasks/:subtaskId', updateSubTask)

module.exports = router;
