import React, { useState } from 'react';
import { X } from 'lucide-react';
import api from '../services/api';
import LoadingSpinner from './LoadingSpinner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const InviteMemberModal = ({ board, onClose, onMemberInvited }) => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      await api.post(`/boards/${board._id}/invite`, { email: email.trim() });
      setSuccess(`Invitation sent to ${email}`);
      setEmail('');
      onMemberInvited();
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to send invitation');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={true} onOpenChange={() => onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite to {board.name}</DialogTitle>
          <DialogDescription>
            Invite team members to collaborate on this board.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="bg-destructive/10 border border-destructive/20 text-destructive px-4 py-3 rounded-md">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green/10 border border-green/20 text-green-800 px-4 py-3 rounded-md">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium">
              Email Address
            </label>
            <Input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter email address"
              required
              disabled={loading}
            />
            <p className="text-xs text-muted-foreground">
              The user must already have an account to be invited.
            </p>
          </div>

          <div className="flex justify-end space-x-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading || !email.trim()}
            >
              {loading ? <LoadingSpinner size="sm" message="" /> : 'Send Invitation'}
            </Button>
          </div>
        </form>

        <div className="space-y-4">
          <div>
            <h3 className="text-sm font-medium mb-2">Current Members</h3>
            <div className="space-y-2">
              {board.members.map((member) => (
                <div key={member.userId._id} className="flex items-center justify-between p-2 border rounded">
                  <div className="flex items-center space-x-2">
                    <span className="text-sm font-medium">{member.userId.name}</span>
                    <span className="text-xs text-muted-foreground">({member.userId.email})</span>
                  </div>
                  <Badge variant={member.role === 'owner' ? 'default' : 'secondary'}>
                    {member.role}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default InviteMemberModal;