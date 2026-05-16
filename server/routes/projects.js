const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { projectMember, projectAdmin } = require('../middleware/roleCheck');
const {
  getProjects,
  createProject,
  getProject,
  updateProject,
  deleteProject,
  addMember,
  removeMember,
  projectValidation
} = require('../controllers/projectController');
const {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
  taskValidation
} = require('../controllers/taskController');

// Project routes
router.get('/', auth, getProjects);
router.post('/', auth, projectValidation, createProject);
router.get('/:id', auth, getProject);
router.put('/:id', auth, projectAdmin, projectValidation, updateProject);
router.delete('/:id', auth, projectAdmin, deleteProject);

// Member management
router.post('/:id/members', auth, projectAdmin, addMember);
router.delete('/:id/members/:userId', auth, projectAdmin, removeMember);

// Task routes (nested under projects)
router.get('/:projectId/tasks', auth, projectMember, getTasks);
router.post('/:projectId/tasks', auth, projectAdmin, taskValidation, createTask);
router.put('/:projectId/tasks/:taskId', auth, projectMember, updateTask);
router.delete('/:projectId/tasks/:taskId', auth, projectAdmin, deleteTask);

module.exports = router;
