import React, { useState } from 'react';
import api from '../services/api';
import LoadingSpinner from './LoadingSpinner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const CreateBoardModal = ({ onClose, onBoardCreated }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    backgroundColor: '#0079bf'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const backgroundColors = [
    '#0079bf', // Blue
    '#d29034', // Orange
    '#519839', // Green
    '#b04632', // Red
    '#89609e', // Purple
    '#cd5a91', // Pink
    '#4bbf6b', // Light green
    '#00aecc', // Teal
  ];

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleColorSelect = (color) => {
    setFormData({
      ...formData,
      backgroundColor: color
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await api.post('/boards', formData);
      onBoardCreated(response.data.board);
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to create board');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={true} onOpenChange={() => onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create New Board</DialogTitle>
          <DialogDescription>
            Create a new board to organize your tasks and collaborate with your team.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="bg-destructive/10 border border-destructive/20 text-destructive px-4 py-3 rounded-md">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="name" className="text-sm font-medium">
              Board Name *
            </label>
            <Input
              type="text"
              id="name"
              name="name"
              required
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter board name"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="description" className="text-sm font-medium">
              Description
            </label>
            <Textarea
              id="description"
              name="description"
              rows={3}
              value={formData.description}
              onChange={handleChange}
              placeholder="Enter board description (optional)"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">
              Background Color
            </label>
            <div className="flex space-x-2">
              {backgroundColors.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => handleColorSelect(color)}
                  className={`w-8 h-8 rounded-full border-2 ${
                    formData.backgroundColor === color ? 'border-primary' : 'border-border'
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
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
              disabled={loading}
            >
              {loading ? <LoadingSpinner size="sm" message="" /> : 'Create Board'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CreateBoardModal;