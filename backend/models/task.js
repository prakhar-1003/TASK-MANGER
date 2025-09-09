const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const Schema = mongoose.Schema;

const subtaskSchema = new Schema({
    text: { type: String, required: true },
    completed: { type: Boolean, default: false }
});

const taskSchema = new Schema({
    title: { type: String, required: true },
    deadline: { type: Date },
    priority: { type: String, enum: ['low', 'medium', 'high'], default: 'low' },
    completed: { type: Boolean, default: false },
    subtasks: [subtaskSchema],
    user_id: { type: String, required: true } 
}, { timestamps: true });

module.exports = mongoose.model('Task', taskSchema);
