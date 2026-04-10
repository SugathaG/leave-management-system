const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '../data');
const usersFile = path.join(dataDir, 'users.json');
const leavesFile = path.join(dataDir, 'leaves.json');

// Read data from JSON file
const readData = (filename) => {
  try {
    const data = fs.readFileSync(filename, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error(`Error reading ${filename}:`, error);
    return [];
  }
};

// Write data to JSON file
const writeData = (filename, data) => {
  try {
    fs.writeFileSync(filename, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (error) {
    console.error(`Error writing ${filename}:`, error);
    return false;
  }
};

// Get all users
const getUsers = () => readData(usersFile);

// Save users
const saveUsers = (users) => writeData(usersFile, users);

// Get all leaves
const getLeaves = () => readData(leavesFile);

// Save leaves
const saveLeaves = (leaves) => writeData(leavesFile, leaves);

// Find user by email or register number/faculty ID
const findUser = (identifier) => {
  const users = getUsers();
  return users.find(user => 
    user.email === identifier || 
    user.registerNumber === identifier || 
    user.facultyId === identifier
  );
};

// Find user by ID
const findUserById = (id) => {
  const users = getUsers();
  return users.find(user => user.id === id);
};

// Add new user
const addUser = (user) => {
  const users = getUsers();
  users.push(user);
  return saveUsers(users);
};

// Update user
const updateUser = (id, updates) => {
  const users = getUsers();
  const index = users.findIndex(user => user.id === id);
  if (index !== -1) {
    users[index] = { ...users[index], ...updates };
    return saveUsers(users);
  }
  return false;
};

// Add new leave
const addLeave = (leave) => {
  const leaves = getLeaves();
  leaves.push(leave);
  return saveLeaves(leaves);
};

// Update leave
const updateLeave = (id, updates) => {
  const leaves = getLeaves();
  const index = leaves.findIndex(leave => leave.id === id);
  if (index !== -1) {
    leaves[index] = { ...leaves[index], ...updates };
    return saveLeaves(leaves);
  }
  return false;
};

// Get leaves by user ID
const getLeavesByUserId = (userId) => {
  const leaves = getLeaves();
  return leaves.filter(leave => leave.studentId === userId);
};

// Get leaves by department
const getLeavesByDepartment = (department) => {
  const leaves = getLeaves();
  return leaves.filter(leave => leave.department === department);
};

module.exports = {
  getUsers,
  saveUsers,
  getLeaves,
  saveLeaves,
  findUser,
  findUserById,
  addUser,
  updateUser,
  addLeave,
  updateLeave,
  getLeavesByUserId,
  getLeavesByDepartment
};
