const Task = require('../models/task');
const mongoose = require('mongoose');

const getTasks = async (req, res) => {
  const user_id = req.user._id;
  try {
    const tasks = await Task.find({ user_id }).sort({ createdAt: -1 });
    res.status(200).json(tasks);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

const getTask = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(404).json({ error: 'No such task' });
  }
  const task = await Task.findById(id);
  if (!task) {
    return res.status(404).json({ error: 'No such task' });
  }
  res.status(200).json(task);
};

const createTask = async (req, res) => {
  const { title, deadline, priority, subtasks } = req.body;
  try {
    const user_id = req.user._id;
    const task = await Task.create({ title, deadline, priority, subtasks, completed: false, user_id });
    res.status(201).json(task);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

const deleteTask = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(404).json({ error: 'No such task' });
  }
  const task = await Task.findOneAndDelete({ _id: id, user_id: req.user._id });
  if (!task) {
    return res.status(404).json({ error: 'No such task' });
  }
  res.status(200).json(task);
};

const updateTask = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(404).json({ error: 'No such task' });
  }
  const task = await Task.findOneAndUpdate({ _id: id, user_id: req.user._id }, { ...req.body }, { new: true });
  if (!task) {
    return res.status(404).json({ error: 'No such task' });
  }
  res.status(200).json(task);
};

const updateSubTask = async (req, res) => {
  const { id, subtaskId } = req.params;
  const { completed } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(404).json({ error: 'Invalid task ID' });
  }

  try {
    const task = await Task.findOne({ _id: id, user_id: req.user._id });
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const subtask = task.subtasks.id(subtaskId);
    if (!subtask) return res.status(404).json({ error: 'Subtask not found' });

    subtask.completed = completed;
    await task.save();

    res.status(200).json({ message: 'Subtask updated', subtask });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = {
  getTasks,
  getTask,
  createTask,
  deleteTask,
  updateTask,
  updateSubTask
};
