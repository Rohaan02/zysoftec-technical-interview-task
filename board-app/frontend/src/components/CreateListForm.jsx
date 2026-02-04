import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import api from '../services/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card as UICard, CardContent } from '@/components/ui/card';

const CreateListForm = ({ boardId, onListCreated }) => {
  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    setLoading(true);
    try {
      const response = await api.post('/lists', {
        boardId,
        name: name.trim()
      });
      onListCreated(response.data.list);
      setName('');
      setIsCreating(false);
    } catch (error) {
      console.error('Error creating list:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setName('');
    setIsCreating(false);
  };

  if (!isCreating) {
    return (
      <UICard className="w-80 flex-shrink-0 bg-card/50 backdrop-blur-sm border-border/50 shadow-sm min-h-[500px]">
        <CardContent className="p-4 flex items-center justify-center">
          <Button
            variant="ghost"
            onClick={() => setIsCreating(true)}
            className="text-muted-foreground hover:text-foreground"
          >
            <Plus size={20} />
            <span className="ml-2">Add another list</span>
          </Button>
        </CardContent>
      </UICard>
    );
  }

  return (
    <UICard className="w-80 flex-shrink-0 bg-card/50 backdrop-blur-sm border-border/50 shadow-sm">
      <CardContent className="p-4">
        <form onSubmit={handleSubmit} className="space-y-3">
          <Input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter list title..."
            autoFocus
            disabled={loading}
          />

          <div className="flex items-center space-x-2">
            <Button
              type="submit"
              disabled={loading || !name.trim()}
              size="sm"
            >
              {loading ? 'Creating...' : 'Add List'}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCancel}
              disabled={loading}
            >
              <X size={16} />
            </Button>
          </div>
        </form>
      </CardContent>
    </UICard>
  );
};

export default CreateListForm;