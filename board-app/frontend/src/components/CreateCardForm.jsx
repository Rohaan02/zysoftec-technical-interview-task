import React, { useState } from 'react';
import { X } from 'lucide-react';
import api from '../services/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

const CreateCardForm = ({ listId, boardId, onCardCreated, onCancel }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [labels, setLabels] = useState([]);
  const [dueDate, setDueDate] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    setLoading(true);
    try {
      const cardData = {
        listId,
        title: title.trim(),
        description: description.trim() || undefined,
        labels: labels.filter(label => label.name.trim()),
        dueDate: dueDate || undefined
      };

      const response = await api.post('/cards', cardData);
      onCardCreated(response.data.card);
      // Reset form
      setTitle('');
      setDescription('');
      setLabels([]);
      setDueDate('');
    } catch (error) {
      console.error('Error creating card:', error);
    } finally {
      setLoading(false);
    }
  };

  const addLabel = () => {
    setLabels([...labels, { name: '', color: '#61bd4f' }]);
  };

  const updateLabel = (index, field, value) => {
    const newLabels = [...labels];
    newLabels[index][field] = value;
    setLabels(newLabels);
  };

  const removeLabel = (index) => {
    setLabels(labels.filter((_, i) => i !== index));
  };

  return (
    <div className="card mt-3">
      <form onSubmit={handleSubmit} className="space-y-3">
        <Input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Enter card title..."
          autoFocus
          disabled={loading}
        />

        <Textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Enter description (optional)..."
          rows={3}
          disabled={loading}
        />

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium">Labels</label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addLabel}
              disabled={loading}
            >
              + Add Label
            </Button>
          </div>

          {labels.map((label, index) => (
            <div key={index} className="flex items-center space-x-2 mb-2">
              <Input
                type="text"
                value={label.name}
                onChange={(e) => updateLabel(index, 'name', e.target.value)}
                placeholder="Label name"
                className="flex-1"
                disabled={loading}
              />
              <input
                type="color"
                value={label.color}
                onChange={(e) => updateLabel(index, 'color', e.target.value)}
                className="w-8 h-8 border border-border rounded cursor-pointer"
                disabled={loading}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => removeLabel(index)}
                disabled={loading}
              >
                <X size={14} />
              </Button>
            </div>
          ))}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Due Date (optional)
          </label>
          <Input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            disabled={loading}
          />
        </div>

        <div className="flex items-center space-x-2">
          <Button
            type="submit"
            disabled={loading || !title.trim()}
            size="sm"
          >
            {loading ? 'Creating...' : 'Add Card'}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onCancel}
            disabled={loading}
          >
            <X size={16} />
          </Button>
        </div>
      </form>
    </div>
  );
};

export default CreateCardForm;