const express = require('express');
const { body, validationResult } = require('express-validator');
const Board = require('../models/Board');
const List = require('../models/List');
const Card = require('../models/Card');
const AuditLog = require('../models/AuditLog');
const { authenticate, authorizeBoardAccess, authorizeBoardOwner } = require('../middleware/auth');

const router = express.Router();

// Get all boards for authenticated user
router.get('/', authenticate, async (req, res) => {
  try {
    const userId = req.user._id;

    const boards = await Board.find({
      $or: [
        { ownerId: userId },
        { 'members.userId': userId }
      ]
    })
    .populate('ownerId', 'name email')
    .populate('members.userId', 'name email')
    .sort({ updatedAt: -1 });

    res.json({ boards });
  } catch (error) {
    console.error('Get boards error:', error);
    res.status(500).json({ message: 'Failed to get boards' });
  }
});

// Get single board with lists and cards
router.get('/:boardId', authenticate, authorizeBoardAccess, async (req, res) => {
  try {
    const { boardId } = req.params;

    const board = await Board.findById(boardId)
      .populate('ownerId', 'name email')
      .populate('members.userId', 'name email');

    if (!board) {
      return res.status(404).json({ message: 'Board not found' });
    }

    // Get lists for this board
    const lists = await List.find({ boardId, isArchived: false })
      .sort({ order: 1 });

    // Get all cards for these lists
    const listIds = lists.map(list => list._id);
    const cards = await Card.find({
      listId: { $in: listIds },
      isArchived: false
    })
      .sort({ order: 1 })
      .populate('createdBy', 'name email')
      .populate('assignedTo', 'name email');

    // Associate cards with their lists
    const listsWithCards = lists.map(list => ({
      ...list.toObject(),
      cards: cards.filter(card => card.listId.equals(list._id))
    }));

    res.json({
      board,
      lists: listsWithCards,
      userRole: req.userRole
    });
  } catch (error) {
    console.error('Get board error:', error);
    res.status(500).json({ message: 'Failed to get board' });
  }
});

// Create new board
router.post('/', authenticate, [
  body('name').trim().isLength({ min: 1, max: 100 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, description, backgroundColor } = req.body;
    const userId = req.user._id;

    const board = new Board({
      name,
      description: description || '',
      backgroundColor: backgroundColor || '#0079bf',
      ownerId: userId,
      members: [{
        userId,
        role: 'owner',
        invitedAt: new Date()
      }]
    });

    await board.save();

    // Log audit event
    await AuditLog.create({
      boardId: board._id,
      userId,
      action: 'board_created',
      entityType: 'board',
      entityId: board._id,
      details: { name, description },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    const populatedBoard = await Board.findById(board._id)
      .populate('ownerId', 'name email')
      .populate('members.userId', 'name email');

    res.status(201).json({
      message: 'Board created successfully',
      board: populatedBoard
    });
  } catch (error) {
    console.error('Create board error:', error);
    res.status(500).json({ message: 'Failed to create board' });
  }
});

// Update board
router.put('/:boardId', authenticate, authorizeBoardOwner, [
  body('name').optional().trim().isLength({ min: 1, max: 100 }),
  body('description').optional().isLength({ max: 500 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { boardId } = req.params;
    const { name, description, backgroundColor } = req.body;
    const userId = req.user._id;

    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (backgroundColor !== undefined) updateData.backgroundColor = backgroundColor;

    const oldBoard = await Board.findById(boardId);
    const board = await Board.findByIdAndUpdate(boardId, updateData, { new: true })
      .populate('ownerId', 'name email')
      .populate('members.userId', 'name email');

    // Log audit event
    await AuditLog.create({
      boardId,
      userId,
      action: 'board_updated',
      entityType: 'board',
      entityId: boardId,
      oldValues: {
        name: oldBoard.name,
        description: oldBoard.description,
        backgroundColor: oldBoard.backgroundColor
      },
      newValues: updateData,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({
      message: 'Board updated successfully',
      board
    });
  } catch (error) {
    console.error('Update board error:', error);
    res.status(500).json({ message: 'Failed to update board' });
  }
});

// Delete board
router.delete('/:boardId', authenticate, authorizeBoardOwner, async (req, res) => {
  try {
    const { boardId } = req.params;
    const userId = req.user._id;

    const board = await Board.findById(boardId);
    if (!board) {
      return res.status(404).json({ message: 'Board not found' });
    }

    // Delete all lists and cards associated with this board
    await List.deleteMany({ boardId });
    // Note: Cards are deleted via cascade when lists are deleted (if we set up cascading)

    await Board.findByIdAndDelete(boardId);

    // Log audit event
    await AuditLog.create({
      boardId,
      userId,
      action: 'board_deleted',
      entityType: 'board',
      entityId: boardId,
      details: { name: board.name },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({ message: 'Board deleted successfully' });
  } catch (error) {
    console.error('Delete board error:', error);
    res.status(500).json({ message: 'Failed to delete board' });
  }
});

// Invite member to board
router.post('/:boardId/invite', authenticate, authorizeBoardOwner, [
  body('email').isEmail().normalizeEmail()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { boardId } = req.params;
    const { email } = req.body;
    const userId = req.user._id;

    const board = await Board.findById(boardId);
    if (!board) {
      return res.status(404).json({ message: 'Board not found' });
    }

    // Check if user already exists
    const invitedUser = await require('../models/User').findOne({ email });
    if (!invitedUser) {
      return res.status(404).json({ message: 'User with this email not found' });
    }

    // Check if user is already a member
    if (board.isMember(invitedUser._id)) {
      return res.status(409).json({ message: 'User is already a member of this board' });
    }

    // Add member to board
    board.members.push({
      userId: invitedUser._id,
      role: 'member',
      invitedAt: new Date()
    });

    await board.save();

    // Log audit event
    await AuditLog.create({
      boardId,
      userId,
      action: 'member_invited',
      entityType: 'member',
      entityId: invitedUser._id,
      details: { email, invitedBy: userId },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    const updatedBoard = await Board.findById(boardId)
      .populate('ownerId', 'name email')
      .populate('members.userId', 'name email');

    res.json({
      message: 'Member invited successfully',
      board: updatedBoard
    });
  } catch (error) {
    console.error('Invite member error:', error);
    res.status(500).json({ message: 'Failed to invite member' });
  }
});

// Remove member from board
router.delete('/:boardId/members/:memberId', authenticate, authorizeBoardOwner, async (req, res) => {
  try {
    const { boardId, memberId } = req.params;
    const userId = req.user._id;

    const board = await Board.findById(boardId);
    if (!board) {
      return res.status(404).json({ message: 'Board not found' });
    }

    // Cannot remove owner
    if (board.ownerId.equals(memberId)) {
      return res.status(400).json({ message: 'Cannot remove board owner' });
    }

    // Remove member
    board.members = board.members.filter(member => !member.userId.equals(memberId));
    await board.save();

    // Log audit event
    await AuditLog.create({
      boardId,
      userId,
      action: 'member_removed',
      entityType: 'member',
      entityId: memberId,
      details: { removedBy: userId },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    const updatedBoard = await Board.findById(boardId)
      .populate('ownerId', 'name email')
      .populate('members.userId', 'name email');

    res.json({
      message: 'Member removed successfully',
      board: updatedBoard
    });
  } catch (error) {
    console.error('Remove member error:', error);
    res.status(500).json({ message: 'Failed to remove member' });
  }
});

module.exports = router;