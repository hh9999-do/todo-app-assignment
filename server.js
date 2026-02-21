const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('./models/User');
const Task = require('./models/Task');

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.set('view engine', 'ejs');

mongoose.connect('mongodb://127.0.0.1:27017/todo_db')
  .then(() => console.log('Đã kết nối MongoDB thành công!'))
  .catch(err => console.error('Lỗi kết nối MongoDB:', err));

app.post('/api/users/register', async (req, res) => {
    try {
        const { username, password, fullName, role } = req.body;
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({ username, password: hashedPassword, fullName, role });
        await newUser.save();
        res.status(201).json({ message: 'Tạo user thành công', user: newUser });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.get('/api/tasks', async (req, res) => {
    const tasks = await Task.find().populate('assignedUsers.user', 'username fullName');
    res.json(tasks);
});

app.get('/api/tasks/user/:username', async (req, res) => {
    const user = await User.findOne({ username: req.params.username });
    if (!user) return res.status(404).json({ message: 'Không tìm thấy user' });
    
    const tasks = await Task.find({ 'assignedUsers.user': user._id });
    res.json(tasks);
});

app.get('/api/tasks/today', async (req, res) => {
    const startOfDay = new Date(); startOfDay.setHours(0,0,0,0);
    const endOfDay = new Date(); endOfDay.setHours(23,59,59,999);
    
    const tasks = await Task.find({ createdAt: { $gte: startOfDay, $lte: endOfDay } });
    res.json(tasks);
});


app.get('/api/tasks/incomplete', async (req, res) => {
    const tasks = await Task.find({ globalIsDone: false });
    res.json(tasks);
});


app.get('/api/tasks/nguyen', async (req, res) => {
    const users = await User.find({ fullName: { $regex: /^nguyễn/i } });
    const userIds = users.map(u => u._id);
    const tasks = await Task.find({ 'assignedUsers.user': { $in: userIds } });
    res.json(tasks);
});

app.get('/', async (req, res) => {
    const tasks = await Task.find().populate('assignedUsers.user');
    const users = await User.find();
    
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.globalIsDone).length;
    const progress = totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

    const currentUser = await User.findOne({ role: 'admin' }) || users[0];

    res.render('index', { tasks, users, currentUser, progress });
});

app.post('/web/tasks/add', async (req, res) => {
    const newTask = new Task({
        title: req.body.title,
        assignedUsers: [{ user: req.body.userId }] 
    });
    await newTask.save();
    res.redirect('/'); 
});

app.post('/web/tasks/delete/:id', async (req, res) => {
    await Task.findByIdAndDelete(req.params.id);
    res.redirect('/');
});

app.post('/web/tasks/:taskId/done/:userId', async (req, res) => {
    const { taskId, userId } = req.params;
    const task = await Task.findById(taskId);
    
    const assignment = task.assignedUsers.find(a => a.user.toString() === userId);
    if(assignment) {
        assignment.isDone = true;
        assignment.doneAt = new Date();
    }

    const isAllDone = task.assignedUsers.every(a => a.isDone === true);
    if (isAllDone) {
        task.globalIsDone = true;
        task.globalDoneAt = new Date();
    }

    await task.save();
    res.redirect('/');
});

app.post('/web/tasks/:taskId/assign', async (req, res) => {
    const task = await Task.findById(req.params.taskId);
    const assignUserId = req.body.assignUserId;
    
    if (!task.assignedUsers.some(a => a.user.toString() === assignUserId)) {
        task.assignedUsers.push({ user: assignUserId, isDone: false });
        task.globalIsDone = false; 
        await task.save();
    }
    res.redirect('/');
});

app.listen(3000, () => {
    console.log(' Server đang chạy tại http://localhost:3000');
});