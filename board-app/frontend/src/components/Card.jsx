import React, { useState, useEffect, useRef } from 'react';
import { Calendar, User, MoreHorizontal, ChevronUp, ChevronDown } from 'lucide-react';
import { format } from 'date-fns';
import api from '../services/api';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

const TrelloCard = ({ card, listId, boardId, onCardUpdated, onCardDeleted, onCardMoved }) => {
  const [showMenu, setShowMenu] = useState(false);
  const [showMoveMenu, setShowMoveMenu] = useState(false);
  const [availableLists, setAvailableLists] = useState([]);
  const cardRef = useRef(null);

  // Close menus when clicking outside or pressing escape
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (cardRef.current && !cardRef.current.contains(event.target)) {
        setShowMenu(false);
        setShowMoveMenu(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setShowMenu(false);
        setShowMoveMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleDelete = async () => {
    try {
      await api.delete(`/cards/${card._id}`);
      onCardDeleted();
    } catch (error) {
      console.error('Error deleting card:', error);
    }
    setShowMenu(false);
  };

  const handleMoveClick = async () => {
    if (showMoveMenu) {
      // If move menu is already open, close it
      setShowMoveMenu(false);
      setShowMenu(false);
      return;
    }

    try {
      // Fetch available lists for this board
      const response = await api.get(`/lists/board/${boardId}`);
      setAvailableLists(response.data.lists.filter(list => list._id !== listId));
      setShowMoveMenu(true);
      setShowMenu(false);
    } catch (error) {
      console.error('Error fetching lists:', error);
    }
  };

  const handleMoveToList = async (targetListId) => {
    try {
      // Find the target list to get card count for ordering
      const targetList = availableLists.find(list => list._id === targetListId);
      const newOrder = targetList ? (targetList.cards?.length || 0) : 0;

      await api.put(`/cards/${card._id}/move`, {
        newListId: targetListId,
        newOrder
      });

      onCardMoved(targetListId);
    } catch (error) {
      console.error('Error moving card:', error);
    }
    setShowMoveMenu(false);
  };

  const handleMoveUp = async () => {
    try {
      if (card.order > 0) {
        await api.put(`/cards/${card._id}/move`, {
          newListId: listId,
          newOrder: card.order - 1
        });
        onCardMoved(listId); // Stay in same list
      }
    } catch (error) {
      console.error('Error moving card up:', error);
    }
    setShowMenu(false);
  };

  const handleMoveDown = async () => {
    try {
      // We don't know the total count, so we'll just increment the order
      // The backend will handle the reordering logic
      await api.put(`/cards/${card._id}/move`, {
        newListId: listId,
        newOrder: card.order + 1
      });
      onCardMoved(listId); // Stay in same list
    } catch (error) {
      console.error('Error moving card down:', error);
    }
    setShowMenu(false);
  };

  const isOverdue = card.dueDate && new Date(card.dueDate) < new Date();

  return (
    <Card ref={cardRef} className="group relative">
      <CardContent className="p-3">
        <div className="flex justify-between items-start mb-2">
          <h4 className="font-medium flex-1 pr-2">{card.title}</h4>

          <div className="relative opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="p-1 hover:bg-muted rounded"
            >
              <MoreHorizontal size={14} />
            </button>

            {showMenu && (
              <div className="absolute right-0 mt-1 w-40 bg-popover border border-border rounded-md shadow-lg z-50">
                <button
                  onClick={handleMoveUp}
                  className="flex items-center w-full text-left px-3 py-2 text-sm hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={card.order <= 0}
                >
                  <ChevronUp size={16} className="mr-2" />
                  Move Up
                </button>
                <button
                  onClick={handleMoveDown}
                  className="flex items-center w-full text-left px-3 py-2 text-sm hover:bg-muted"
                >
                  <ChevronDown size={16} className="mr-2" />
                  Move Down
                </button>
                <div className="border-t border-border my-1"></div>
                <button
                  onClick={handleMoveClick}
                  className="block w-full text-left px-3 py-2 text-sm hover:bg-muted"
                >
                  Move to List
                </button>
                <button
                  onClick={handleDelete}
                  className="block w-full text-left px-3 py-2 text-sm text-destructive hover:bg-destructive/10"
                >
                  Delete
                </button>
              </div>
            )}

            {showMoveMenu && (
              <div className="absolute right-0 mt-1 w-40 bg-popover border border-border rounded-md shadow-lg z-50 max-h-48 overflow-y-auto">
                <div className="px-3 py-2 text-xs font-medium border-b">
                  Move to list:
                </div>
                {availableLists.map((list) => (
                  <button
                    key={list._id}
                    onClick={() => handleMoveToList(list._id)}
                    className="block w-full text-left px-3 py-2 text-sm hover:bg-muted"
                  >
                    {list.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {card.description && (
          <p className="text-sm text-muted-foreground mb-2 line-clamp-2">
            {card.description}
          </p>
        )}

        {card.labels && card.labels.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {card.labels.map((label, index) => (
              <Badge
                key={index}
                variant="secondary"
                className="text-xs"
                style={{
                  backgroundColor: label.color,
                  color: 'white'
                }}
              >
                {label.name}
              </Badge>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <div className="flex items-center space-x-3">
            {card.dueDate && (
              <div className={`flex items-center space-x-1 ${isOverdue ? 'text-destructive' : ''}`}>
                <Calendar size={12} />
                <span>{format(new Date(card.dueDate), 'MMM d')}</span>
              </div>
            )}

            {card.assignedTo && card.assignedTo.length > 0 && (
              <div className="flex items-center space-x-1">
                <User size={12} />
                <span>{card.assignedTo.length}</span>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default TrelloCard;