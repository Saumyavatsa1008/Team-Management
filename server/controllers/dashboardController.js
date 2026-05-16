const Task = require('../models/Task');
const Project = require('../models/Project');

// @route   GET /api/dashboard
// @desc    Get dashboard statistics
// @access  Private
const getDashboardStats = async (req, res) => {
  try {
    // Get all projects where user is a member
    const projects = await Project.find({ 'members.user': req.user._id });
    const projectIds = projects.map(p => p._id);

    if (projectIds.length === 0) {
      return res.json({
        totalTasks: 0,
        tasksByStatus: { todo: 0, in_progress: 0, done: 0 },
        tasksByPriority: { low: 0, medium: 0, high: 0, critical: 0 },
        overdueTasks: [],
        tasksPerUser: [],
        recentTasks: [],
        projectCount: 0
      });
    }

    // Total tasks & by status
    const statusAgg = await Task.aggregate([
      { $match: { project: { $in: projectIds } } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const tasksByStatus = { todo: 0, in_progress: 0, done: 0 };
    let totalTasks = 0;
    statusAgg.forEach(s => {
      tasksByStatus[s._id] = s.count;
      totalTasks += s.count;
    });

    // Tasks by priority
    const priorityAgg = await Task.aggregate([
      { $match: { project: { $in: projectIds } } },
      { $group: { _id: '$priority', count: { $sum: 1 } } }
    ]);

    const tasksByPriority = { low: 0, medium: 0, high: 0, critical: 0 };
    priorityAgg.forEach(p => {
      tasksByPriority[p._id] = p.count;
    });

    // Overdue tasks
    const overdueTasks = await Task.find({
      project: { $in: projectIds },
      dueDate: { $lt: new Date() },
      status: { $ne: 'done' }
    })
      .populate('assignedTo', 'name email avatar')
      .populate('project', 'name')
      .sort({ dueDate: 1 })
      .limit(10);

    // Tasks per user
    const tasksPerUser = await Task.aggregate([
      { $match: { project: { $in: projectIds }, assignedTo: { $ne: null } } },
      { $group: { _id: '$assignedTo', total: { $sum: 1 },
        todo: { $sum: { $cond: [{ $eq: ['$status', 'todo'] }, 1, 0] } },
        in_progress: { $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] } },
        done: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } }
      }},
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
      { $unwind: '$user' },
      { $project: {
        _id: 1,
        total: 1, todo: 1, in_progress: 1, done: 1,
        'user.name': 1, 'user.email': 1, 'user.avatar': 1
      }},
      { $sort: { total: -1 } },
      { $limit: 10 }
    ]);

    // Recent tasks
    const recentTasks = await Task.find({ project: { $in: projectIds } })
      .populate('assignedTo', 'name email avatar')
      .populate('project', 'name')
      .sort({ updatedAt: -1 })
      .limit(5);

    res.json({
      totalTasks,
      tasksByStatus,
      tasksByPriority,
      overdueTasks,
      tasksPerUser,
      recentTasks,
      projectCount: projects.length
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { getDashboardStats };
