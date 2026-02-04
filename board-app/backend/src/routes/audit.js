const express = require('express');
const AuditLog = require('../models/AuditLog');
const { authenticate, authorizeBoardAccess } = require('../middleware/auth');

const router = express.Router();

// Get audit logs for a board (paginated)
router.get('/:boardId', authenticate, authorizeBoardAccess, async (req, res) => {
  try {
    const { boardId } = req.params;
    const { page = 1, limit = 20, userId, action, entityType } = req.query;

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    // Build filter query
    const filterQuery = { boardId };

    if (userId) {
      filterQuery.userId = userId;
    }

    if (action) {
      filterQuery.action = action;
    }

    if (entityType) {
      filterQuery.entityType = entityType;
    }

    // Get total count for pagination
    const total = await AuditLog.countDocuments(filterQuery);

    // Get audit logs with pagination
    const auditLogs = await AuditLog.find(filterQuery)
      .populate('userId', 'name email')
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limitNum);

    const totalPages = Math.ceil(total / limitNum);

    res.json({
      auditLogs,
      pagination: {
        currentPage: pageNum,
        totalPages,
        totalItems: total,
        itemsPerPage: limitNum,
        hasNextPage: pageNum < totalPages,
        hasPrevPage: pageNum > 1
      }
    });
  } catch (error) {
    console.error('Get audit logs error:', error);
    res.status(500).json({ message: 'Failed to get audit logs' });
  }
});

// Get audit log actions summary for a board
router.get('/:boardId/summary', authenticate, authorizeBoardAccess, async (req, res) => {
  try {
    const { boardId } = req.params;
    const { days = 30 } = req.query;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const summary = await AuditLog.aggregate([
      {
        $match: {
          boardId: require('mongoose').Types.ObjectId(boardId),
          timestamp: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: {
            action: '$action',
            date: {
              $dateToString: {
                format: '%Y-%m-%d',
                date: '$timestamp'
              }
            }
          },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { '_id.date': -1, '_id.action': 1 }
      }
    ]);

    res.json({ summary });
  } catch (error) {
    console.error('Get audit summary error:', error);
    res.status(500).json({ message: 'Failed to get audit summary' });
  }
});

module.exports = router;