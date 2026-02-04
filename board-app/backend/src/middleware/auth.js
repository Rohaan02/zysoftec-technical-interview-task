const { verifyAccessToken } = require('../utils/jwt');
const User = require('../models/User');
const Board = require('../models/Board');

// Verify JWT token and attach user to request
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({ message: 'Access token required' });
    }

    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.userId).select('-password');

    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid access token' });
  }
};

// Check if user is board member (owner or member)
const authorizeBoardAccess = async (req, res, next) => {
  try {
    const { boardId } = req.params;
    const userId = req.user._id;

    const board = await Board.findById(boardId);
    if (!board) {
      return res.status(404).json({ message: 'Board not found' });
    }

    if (!board.isMember(userId)) {
      return res.status(403).json({ message: 'Access denied. You are not a member of this board.' });
    }

    req.board = board;
    req.userRole = board.getUserRole(userId);
    next();
  } catch (error) {
    return res.status(500).json({ message: 'Authorization check failed' });
  }
};

// Check if user is board owner
const authorizeBoardOwner = async (req, res, next) => {
  try {
    const { boardId } = req.params;
    const userId = req.user._id;

    const board = await Board.findById(boardId);
    if (!board) {
      return res.status(404).json({ message: 'Board not found' });
    }

    if (!board.isOwner(userId)) {
      return res.status(403).json({ message: 'Access denied. Owner permission required.' });
    }

    req.board = board;
    req.userRole = 'owner';
    next();
  } catch (error) {
    return res.status(500).json({ message: 'Authorization check failed' });
  }
};

module.exports = {
  authenticate,
  authorizeBoardAccess,
  authorizeBoardOwner
};