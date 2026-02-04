const express = require('express');
const { body, validationResult } = require('express-validator');
const Card = require('../models/Card');
const List = require('../models/List');
const Board = require('../models/Board');
const AuditLog = require('../models/AuditLog');
const { authenticate, authorizeBoardAccess } = require('../middleware/auth');

const router = express.Router();

// Get all cards for a list
router.get('/list/:listId', authenticate, async (req, res) => {
  try {
    const { listId } = req.params;
    const userId = req.user._id;

    // Check if user has access to the board containing this list
    const list = await List.findById(listId).populate('boardId');
    if (!list) {
      return res.status(404).json({ message: 'List not found' });
    }

    const board = list.boardId;
    if (!board.isMember(userId)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const cards = await Card.find({ listId, isArchived: false })
      .sort({ order: 1 })
      .populate('createdBy', 'name email')
      .populate('assignedTo', 'name email');

    res.json({ cards });
  } catch (error) {
    console.error('Get cards error:', error);
    res.status(500).json({ message: 'Failed to get cards' });
  }
});

// Create new card
router.post('/', authenticate, [
  body('listId').isMongoId(),
  body('title').trim().isLength({ min: 1, max: 200 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { listId, title, description, labels, dueDate, assignedTo } = req.body;
    const userId = req.user._id;

    // Check if user has access to the board
    const list = await List.findById(listId).populate('boardId');
    if (!list) {
      return res.status(404).json({ message: 'List not found' });
    }

    const board = list.boardId;
    if (!board.isMember(userId)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Get the highest order for this list
    const lastCard = await Card.findOne({ listId }).sort({ order: -1 });
    const order = lastCard ? lastCard.order + 1 : 0;

    const card = new Card({
      listId,
      title,
      description: description || '',
      labels: labels || [],
      dueDate,
      order,
      createdBy: userId,
      assignedTo: assignedTo || []
    });

    await card.save();

    const populatedCard = await Card.findById(card._id)
      .populate('createdBy', 'name email')
      .populate('assignedTo', 'name email');

    // Log audit event
    await AuditLog.create({
      boardId: board._id,
      userId,
      action: 'card_created',
      entityType: 'card',
      entityId: card._id,
      details: { title, listId, order },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.status(201).json({
      message: 'Card created successfully',
      card: populatedCard
    });
  } catch (error) {
    console.error('Create card error:', error);
    res.status(500).json({ message: 'Failed to create card' });
  }
});

// Update card
router.put('/:cardId', authenticate, [
  body('title').optional().trim().isLength({ min: 1, max: 200 }),
  body('description').optional().isLength({ max: 1000 }),
  body('labels').optional().isArray(),
  body('dueDate').optional().isISO8601(),
  body('assignedTo').optional().isArray()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { cardId } = req.params;
    const updateData = req.body;
    const userId = req.user._id;

    // Find card and check board access
    const card = await Card.findById(cardId).populate({
      path: 'listId',
      populate: { path: 'boardId' }
    });

    if (!card) {
      return res.status(404).json({ message: 'Card not found' });
    }

    const board = card.listId.boardId;
    if (!board.isMember(userId)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const oldValues = {
      title: card.title,
      description: card.description,
      labels: card.labels,
      dueDate: card.dueDate,
      assignedTo: card.assignedTo
    };

    // Update card
    Object.keys(updateData).forEach(key => {
      if (updateData[key] !== undefined) {
        card[key] = updateData[key];
      }
    });

    await card.save();

    const populatedCard = await Card.findById(cardId)
      .populate('createdBy', 'name email')
      .populate('assignedTo', 'name email');

    // Log audit event
    await AuditLog.create({
      boardId: board._id,
      userId,
      action: 'card_updated',
      entityType: 'card',
      entityId: cardId,
      oldValues,
      newValues: updateData,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({
      message: 'Card updated successfully',
      card: populatedCard
    });
  } catch (error) {
    console.error('Update card error:', error);
    res.status(500).json({ message: 'Failed to update card' });
  }
});

// Delete card
router.delete('/:cardId', authenticate, async (req, res) => {
  try {
    const { cardId } = req.params;
    const userId = req.user._id;

    // Find card and check board access
    const card = await Card.findById(cardId).populate({
      path: 'listId',
      populate: { path: 'boardId' }
    });

    if (!card) {
      return res.status(404).json({ message: 'Card not found' });
    }

    const board = card.listId.boardId;
    if (!board.isMember(userId)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await Card.findByIdAndDelete(cardId);

    // Log audit event
    await AuditLog.create({
      boardId: board._id,
      userId,
      action: 'card_deleted',
      entityType: 'card',
      entityId: cardId,
      details: { title: card.title, listId: card.listId._id },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({ message: 'Card deleted successfully' });
  } catch (error) {
    console.error('Delete card error:', error);
    res.status(500).json({ message: 'Failed to delete card' });
  }
});

// Move card to different list or reorder within same list
router.put('/:cardId/move', authenticate, [
  body('newListId').isMongoId(),
  body('newOrder').isInt({ min: 0 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { cardId } = req.params;
    const { newListId, newOrder } = req.body;
    const userId = req.user._id;

    // Find card and check board access
    const card = await Card.findById(cardId).populate({
      path: 'listId',
      populate: { path: 'boardId' }
    });

    if (!card) {
      return res.status(404).json({ message: 'Card not found' });
    }

    const currentBoard = card.listId.boardId;
    if (!currentBoard.isMember(userId)) {
      return res.status(403).json({ message: 'Access denied to current board' });
    }

    // Check if moving to different list
    let targetBoard = currentBoard;
    if (newListId !== card.listId._id.toString()) {
      // Check access to target list's board
      const targetList = await List.findById(newListId).populate('boardId');
      if (!targetList) {
        return res.status(404).json({ message: 'Target list not found' });
      }

      targetBoard = targetList.boardId;
      if (!targetBoard.isMember(userId)) {
        return res.status(403).json({ message: 'Access denied to target board' });
      }
    }

    const oldListId = card.listId._id;
    const oldOrder = card.order;
    const isSameList = oldListId.toString() === newListId;

    // Handle reordering within the same list
    if (isSameList) {
      if (newOrder > oldOrder) {
        // Moving down: decrement cards between old and new position
        await Card.updateMany(
          {
            listId: newListId,
            _id: { $ne: cardId },
            order: { $gt: oldOrder, $lte: newOrder }
          },
          { $inc: { order: -1 } }
        );
      } else if (newOrder < oldOrder) {
        // Moving up: increment cards between new and old position
        await Card.updateMany(
          {
            listId: newListId,
            _id: { $ne: cardId },
            order: { $gte: newOrder, $lt: oldOrder }
          },
          { $inc: { order: 1 } }
        );
      }
      // If newOrder === oldOrder, no reordering needed
    } else {
      // Moving to different list
      // Reorder other cards in the target list
      await Card.updateMany(
        {
          listId: newListId,
          _id: { $ne: cardId },
          order: { $gte: newOrder }
        },
        { $inc: { order: 1 } }
      );

      // Reorder cards in the old list
      await Card.updateMany(
        {
          listId: oldListId,
          order: { $gt: oldOrder }
        },
        { $inc: { order: -1 } }
      );
    }

    // Update card position
    card.listId = newListId;
    card.order = newOrder;
    await card.save();

    // Log audit event
    await AuditLog.create({
      boardId: targetBoard._id,
      userId,
      action: 'card_moved',
      entityType: 'card',
      entityId: cardId,
      details: {
        title: card.title,
        fromListId: oldListId,
        toListId: newListId,
        fromOrder: oldOrder,
        toOrder: newOrder
      },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });

    res.json({ message: 'Card moved successfully' });
  } catch (error) {
    console.error('Move card error:', error);
    res.status(500).json({ message: 'Failed to move card' });
  }
});

// Filter cards by label and due date range
router.get('/filter/:boardId', authenticate, authorizeBoardAccess, async (req, res) => {
  try {
    const { boardId } = req.params;
    const { labels, dueDateStart, dueDateEnd } = req.query;

    // Build filter query
    const filterQuery = {
      isArchived: false
    };

    // Get all lists for this board
    const lists = await List.find({ boardId }).select('_id');
    const listIds = lists.map(list => list._id);
    filterQuery.listId = { $in: listIds };

    // Filter by labels
    if (labels) {
      const labelArray = labels.split(',').map(label => label.trim());
      filterQuery.labels = {
        $elemMatch: {
          name: { $in: labelArray }
        }
      };
    }

    // Filter by due date range
    if (dueDateStart || dueDateEnd) {
      filterQuery.dueDate = {};
      if (dueDateStart) {
        filterQuery.dueDate.$gte = new Date(dueDateStart);
      }
      if (dueDateEnd) {
        filterQuery.dueDate.$lte = new Date(dueDateEnd);
      }
    }

    const cards = await Card.find(filterQuery)
      .populate('listId', 'name')
      .populate('createdBy', 'name email')
      .populate('assignedTo', 'name email')
      .sort({ dueDate: 1, order: 1 });

    res.json({ cards });
  } catch (error) {
    console.error('Filter cards error:', error);
    res.status(500).json({ message: 'Failed to filter cards' });
  }
});

module.exports = router;