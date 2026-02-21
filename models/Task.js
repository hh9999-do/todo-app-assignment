const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
    title: { type: String, required: true },
    assignedUsers: [{
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        isDone: { type: Boolean, default: false },
        doneAt: { type: Date }
    }],
    globalIsDone: { type: Boolean, default: false },
    globalDoneAt: { type: Date },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Task', taskSchema);