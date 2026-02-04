const express = require('express');
const { body, validationResult } = require('express-validator');
const List = require('../models/List');
const Board = require('../models/Board');
const Card = require('../models/Card');
const AuditLog = require('../models/AuditLog');
const { authenticate, authorizeBoardAccess } = require('../middleware/auth');

const router = express.Router();

// Get all lists for a board
router.get('/board/:boardId', authenticate, authorizeBoardAccess, async (req, res) => {
  try {
    const { boardId } = req.params;

    const lists = await List.find({ boardId, isArchived: false })
      .sort({ order: 1 });

    res.json({ lists });
  } catch (error) {
    console.error('Get lists error:', error);
    res.status(500).json({ message: 'Failed to get lists' });
  }
});

// Create new list
router.post('/', authenticate, [
  body('boardId').isMongoId(),
  body('name').trim().isLength({ min: 1, max: 100 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { boardId, name } = req.body;
    const userId = req.user._id;

    // Check if board exists and user has access
    const board = await Board.findById(boardId);
    if (!board) {
      return res.status(404).json({ message: 'Board not found' });
    }

    if (!board.isMember(userId)) {
      return res.status(403).json({ message: 'Access denied. You are not a member of this board.' });
    }

    // Get the highest order for this board
    const lastList = await List.findOne({ boardId }).sort({ order: -1 });
    const order = lastList ? lastList.order + 1 : 0;

    const list = new List({
      boardId,
      name,
      order
    });

    await list.save();

    // Log audit event
    await AuditLog.create({
      boardId,
      userId,
      action: 'list_created',
      entityType: 'list',
      entityId: list._id,
      details: { name, order },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.status(201).json({
      message: 'List created successfully',
      list
    });
  } catch (error) {
    console.error('Create list error:', error);
    res.status(500).json({ message: 'Failed to create list' });
  }
});

// Update list
router.put('/:listId', authenticate, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { listId } = req.params;
    const { name } = req.body;
    const userId = req.user._id;

    // Find list and check board access
    const list = await List.findById(listId).populate('boardId');
    if (!list) {
      return res.status(404).json({ message: 'List not found' });
    }

    const board = list.boardId;
    if (!board.isMember(userId)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const oldName = list.name;
    list.name = name;
    await list.save();

    // Log audit event
    await AuditLog.create({
      boardId: board._id,
      userId,
      action: 'list_updated',
      entityType: 'list',
      entityId: listId,
      oldValues: { name: oldName },
      newValues: { name },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({
      message: 'List updated successfully',
      list
    });
  } catch (error) {
    console.error('Update list error:', error);
    res.status(500).json({ message: 'Failed to update list' });
  }
});

// Delete list
router.delete('/:listId', authenticate, async (req, res) => {
  try {
    const { listId } = req.params;
    const userId = req.user._id;

    // Find list and check board access
    const list = await List.findById(listId).populate('boardId');
    if (!list) {
      return res.status(404).json({ message: 'List not found' });
    }

    const board = list.boardId;
    if (!board.isMember(userId)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Delete all cards in this list
    await Card.deleteMany({ listId });

    await List.findByIdAndDelete(listId);

    // Log audit event
    await AuditLog.create({
      boardId: board._id,
      userId,
      action: 'list_deleted',
      entityType: 'list',
      entityId: listId,
      details: { name: list.name },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({ message: 'List deleted successfully' });
  } catch (error) {
    console.error('Delete list error:', error);
    res.status(500).json({ message: 'Failed to delete list' });
  }
});

// Reorder lists
router.put('/reorder/:boardId', authenticate, authorizeBoardAccess, [
  body('listOrders').isArray({ min: 1 }),
  body('listOrders.*.listId').isMongoId(),
  body('listOrders.*.order').isInt({ min: 0 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { boardId } = req.params;
    const { listOrders } = req.body;
    const userId = req.user._id;

    // Validate that all lists belong to the board
    const listIds = listOrders.map(item => item.listId);
    const lists = await List.find({ _id: { $in: listIds }, boardId });

    if (lists.length !== listOrders.length) {
      return res.status(400).json({ message: 'Invalid list IDs' });
    }

    // Update orders in batch
    const bulkOps = listOrders.map(({ listId, order }) => ({
      updateOne: {
        filter: { _id: listId, boardId },
        update: { order }
      }
    }));

    await List.bulkWrite(bulkOps);

    // Log audit event
    await AuditLog.create({
      boardId,
      userId,
      action: 'list_moved',
      entityType: 'list',
      entityId: boardId, // Using boardId as entity since multiple lists moved
      details: { listOrders },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({ message: 'Lists reordered successfully' });
  } catch (error) {
    console.error('Reorder lists error:', error);
    res.status(500).json({ message: 'Failed to reorder lists' });
  }
});

module.exports = router;