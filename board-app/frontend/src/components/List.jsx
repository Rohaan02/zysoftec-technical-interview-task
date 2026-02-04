import React, { useState } from 'react';
import { MoreHorizontal, Plus } from 'lucide-react';
import TrelloCard from './Card';
import CreateCardForm from './CreateCardForm';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card as UICard, CardContent } from '@/components/ui/card';

const List = ({
  list,
  boardId,
  onListUpdated,
  onListDeleted,
  onCardCreated,
  onCardUpdated,
  onCardDeleted,
  onCardMoved
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(list.name);
  const [showMenu, setShowMenu] = useState(false);
  const [showCreateCard, setShowCreateCard] = useState(false);

  const handleNameSubmit = async (e) => {
    e.preventDefault();
    if (editName.trim() && editName !== list.name) {
      try {
        const response = await import('../services/api').then(api =>
          api.default.put(`/lists/${list._id}`, { name: editName.trim() })
        );
        onListUpdated(response.data.list);
      } catch (error) {
        console.error('Error updating list:', error);
      }
    }
    setIsEditing(false);
  };

  const handleDeleteList = async () => {
    if (window.confirm('Are you sure you want to delete this list? This action cannot be undone.')) {
      try {
        await import('../services/api').then(api =>
          api.default.delete(`/lists/${list._id}`)
        );
        onListDeleted(list._id);
      } catch (error) {
        console.error('Error deleting list:', error);
      }
    }
    setShowMenu(false);
  };

  const sortedCards = (list.cards || []).sort((a, b) => a.order - b.order);

  return (
    <UICard className="w-80 flex-shrink-0 bg-card/50 backdrop-blur-sm border-border/50 shadow-sm min-h-[500px]">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-4">
        {isEditing ? (
          <form onSubmit={handleNameSubmit} className="flex-1 mr-2">
            <Input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onBlur={handleNameSubmit}
              className="text-sm font-medium"
              autoFocus
            />
          </form>
        ) : (
          <h3
            className="font-medium cursor-pointer hover:bg-muted px-2 py-1 rounded"
            onClick={() => setIsEditing(true)}
          >
            {list.name}
          </h3>
        )}

        <div className="relative">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowMenu(!showMenu)}
          >
            <MoreHorizontal size={16} />
          </Button>

          {showMenu && (
            <div className="absolute right-0 mt-1 w-32 bg-popover border border-border rounded-md shadow-lg z-10">
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start"
                onClick={() => {
                  setIsEditing(true);
                  setShowMenu(false);
                }}
              >
                Rename
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start text-destructive hover:text-destructive"
                onClick={handleDeleteList}
              >
                Delete
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-2">
        {sortedCards.map((card) => (
          <TrelloCard
            key={card._id}
            card={card}
            listId={list._id}
            boardId={boardId}
            onCardUpdated={(updatedCard) => onCardUpdated(list._id, updatedCard)}
            onCardDeleted={() => onCardDeleted(list._id, card._id)}
            onCardMoved={(toListId) => onCardMoved(list._id, toListId, card._id)}
          />
        ))}
      </div>

      {showCreateCard ? (
        <CreateCardForm
          listId={list._id}
          boardId={boardId}
          onCardCreated={(newCard) => {
            onCardCreated(list._id, newCard);
            setShowCreateCard(false);
          }}
          onCancel={() => setShowCreateCard(false)}
        />
      ) : (
        <Button
          variant="ghost"
          onClick={() => setShowCreateCard(true)}
          className="flex items-center space-x-2 w-full justify-start p-2 mt-2 text-muted-foreground hover:text-foreground"
        >
          <Plus size={16} />
          <span>Add a card</span>
        </Button>
      )}
      </CardContent>
    </UICard>
  );
};

export default List;