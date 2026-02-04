const mongoose = require('mongoose');

const boardSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  members: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['owner', 'member'],
      default: 'member'
    },
    invitedAt: {
      type: Date,
      default: Date.now
    }
  }],
  description: {
    type: String,
    default: '',
    maxlength: 500
  },
  backgroundColor: {
    type: String,
    default: '#0079bf'
  },
  isArchived: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Index for efficient queries
boardSchema.index({ ownerId: 1 });
boardSchema.index({ 'members.userId': 1 });

// Update updatedAt on save
boardSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Virtual for member count
boardSchema.virtual('memberCount').get(function() {
  return this.members.length;
});

// Method to check if user is a member
boardSchema.methods.isMember = function(userId) {
  return this.ownerId.equals(userId) ||
         this.members.some(member => member.userId.equals(userId));
};

// Method to check if user is owner
boardSchema.methods.isOwner = function(userId) {
  return this.ownerId.equals(userId);
};

// Method to get user role
boardSchema.methods.getUserRole = function(userId) {
  if (this.ownerId.equals(userId)) return 'owner';
  const member = this.members.find(member => member.userId.equals(userId));
  return member ? member.role : null;
};

module.exports = mongoose.model('Board', boardSchema);