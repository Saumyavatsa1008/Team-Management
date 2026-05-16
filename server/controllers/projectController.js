const { validationResult, body } = require('express-validator');
const Project = require('../models/Project');
const Task = require('../models/Task');
const User = require('../models/User');

// Validation rules
const projectValidation = [
  body('name').trim().notEmpty().withMessage('Project name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
  body('description').optional().trim()
    .isLength({ max: 500 }).withMessage('Description cannot exceed 500 characters')
];

// @route   GET /api/projects
// @desc    Get all projects for current user
// @access  Private
const getProjects = async (req, res) => {
  try {
    const projects = await Project.find({ 'members.user': req.user._id })
      .populate('members.user', 'name email avatar')
      .populate('createdBy', 'name email avatar')
      .sort({ updatedAt: -1 });

    // Add task counts
    const projectsWithCounts = await Promise.all(
      projects.map(async (project) => {
        const taskCounts = await Task.aggregate([
          { $match: { project: project._id } },
          { $group: { _id: '$status', count: { $sum: 1 } } }
        ]);

        const counts = { todo: 0, in_progress: 0, done: 0, total: 0 };
        taskCounts.forEach(tc => {
          counts[tc._id] = tc.count;
          counts.total += tc.count;
        });

        return { ...project.toObject(), taskCounts: counts };
      })
    );

    res.json(projectsWithCounts);
  } catch (error) {
    console.error('Get projects error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @route   POST /api/projects
// @desc    Create a new project
// @access  Private
const createProject = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const { name, description } = req.body;

    const project = await Project.create({
      name,
      description: description || '',
      createdBy: req.user._id,
      members: [{ user: req.user._id, role: 'admin' }]
    });

    const populated = await Project.findById(project._id)
      .populate('members.user', 'name email avatar')
      .populate('createdBy', 'name email avatar');

    res.status(201).json({ ...populated.toObject(), taskCounts: { todo: 0, in_progress: 0, done: 0, total: 0 } });
  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @route   GET /api/projects/:id
// @desc    Get project by ID
// @access  Private (members only)
const getProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('members.user', 'name email avatar')
      .populate('createdBy', 'name email avatar');

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Check membership
    const isMember = project.members.some(
      m => m.user._id.toString() === req.user._id.toString()
    );
    if (!isMember) {
      return res.status(403).json({ message: 'Not a member of this project' });
    }

    // Get tasks
    const tasks = await Task.find({ project: project._id })
      .populate('assignedTo', 'name email avatar')
      .populate('createdBy', 'name email avatar')
      .sort({ createdAt: -1 });

    // Get user's role
    const member = project.members.find(
      m => m.user._id.toString() === req.user._id.toString()
    );

    res.json({
      ...project.toObject(),
      tasks,
      userRole: member.role
    });
  } catch (error) {
    console.error('Get project error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @route   PUT /api/projects/:id
// @desc    Update project
// @access  Private (admin only)
const updateProject = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const { name, description } = req.body;
    const project = req.project;

    if (name) project.name = name;
    if (description !== undefined) project.description = description;

    await project.save();

    const populated = await Project.findById(project._id)
      .populate('members.user', 'name email avatar')
      .populate('createdBy', 'name email avatar');

    res.json(populated);
  } catch (error) {
    console.error('Update project error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @route   DELETE /api/projects/:id
// @desc    Delete project and its tasks
// @access  Private (admin only)
const deleteProject = async (req, res) => {
  try {
    await Task.deleteMany({ project: req.project._id });
    await Project.findByIdAndDelete(req.project._id);
    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    console.error('Delete project error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @route   POST /api/projects/:id/members
// @desc    Add member to project
// @access  Private (admin only)
const addMember = async (req, res) => {
  try {
    const { email, role } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'User not found with this email' });
    }

    const project = req.project;

    // Check if already a member
    const existing = project.members.find(
      m => m.user.toString() === user._id.toString()
    );
    if (existing) {
      return res.status(400).json({ message: 'User is already a member' });
    }

    project.members.push({
      user: user._id,
      role: role || 'member'
    });

    await project.save();

    const populated = await Project.findById(project._id)
      .populate('members.user', 'name email avatar')
      .populate('createdBy', 'name email avatar');

    res.json(populated);
  } catch (error) {
    console.error('Add member error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @route   DELETE /api/projects/:id/members/:userId
// @desc    Remove member from project
// @access  Private (admin only)
const removeMember = async (req, res) => {
  try {
    const project = req.project;
    const { userId } = req.params;

    // Cannot remove yourself if you're the only admin
    const adminCount = project.members.filter(m => m.role === 'admin').length;
    const memberToRemove = project.members.find(
      m => m.user.toString() === userId
    );

    if (!memberToRemove) {
      return res.status(404).json({ message: 'Member not found' });
    }

    if (memberToRemove.role === 'admin' && adminCount <= 1) {
      return res.status(400).json({ message: 'Cannot remove the last admin' });
    }

    project.members = project.members.filter(
      m => m.user.toString() !== userId
    );

    await project.save();

    // Unassign tasks from removed member
    await Task.updateMany(
      { project: project._id, assignedTo: userId },
      { assignedTo: null }
    );

    const populated = await Project.findById(project._id)
      .populate('members.user', 'name email avatar')
      .populate('createdBy', 'name email avatar');

    res.json(populated);
  } catch (error) {
    console.error('Remove member error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getProjects,
  createProject,
  getProject,
  updateProject,
  deleteProject,
  addMember,
  removeMember,
  projectValidation
};
