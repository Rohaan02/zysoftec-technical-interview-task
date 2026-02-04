import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import BoardHeader from '../components/BoardHeader';
import List from '../components/List';
import CreateListForm from '../components/CreateListForm';
import InviteMemberModal from '../components/InviteMemberModal';

const Board = () => {
  const { boardId } = useParams();
  const [board, setBoard] = useState(null);
  const [lists, setLists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showInviteModal, setShowInviteModal] = useState(false);

  useEffect(() => {
    fetchBoardData();
  }, [boardId]);

  const fetchBoardData = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/boards/${boardId}`);
      setBoard(response.data.board);
      setLists(response.data.lists);
    } catch (error) {
      setError('Failed to load board');
      console.error('Error fetching board:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleListCreated = (newList) => {
    setLists(prevLists => [...prevLists, newList]);
  };

  const handleListUpdated = (updatedList) => {
    setLists(prevLists =>
      prevLists.map(list =>
        list._id === updatedList._id ? updatedList : list
      )
    );
  };

  const handleListDeleted = (listId) => {
    setLists(prevLists => prevLists.filter(list => list._id !== listId));
  };

  const handleCardCreated = (listId, newCard) => {
    setLists(prevLists =>
      prevLists.map(list =>
        list._id === listId
          ? { ...list, cards: [...(list.cards || []), newCard] }
          : list
      )
    );
  };

  const handleCardUpdated = (listId, updatedCard) => {
    setLists(prevLists =>
      prevLists.map(list =>
        list._id === listId
          ? {
              ...list,
              cards: (list.cards || []).map(card =>
                card._id === updatedCard._id ? updatedCard : card
              )
            }
          : list
      )
    );
  };

  const handleCardDeleted = (listId, cardId) => {
    setLists(prevLists =>
      prevLists.map(list =>
        list._id === listId
          ? { ...list, cards: (list.cards || []).filter(card => card._id !== cardId) }
          : list
      )
    );
  };

  const handleCardMoved = (fromListId, toListId, cardId) => {
    setLists(prevLists => {
      const newLists = [...prevLists];
      const fromList = newLists.find(list => list._id === fromListId);
      const toList = newLists.find(list => list._id === toListId);

      if (!fromList || !toList) return prevLists;

      const cardIndex = fromList.cards.findIndex(card => card._id === cardId);
      if (cardIndex === -1) return prevLists;

      const [movedCard] = fromList.cards.splice(cardIndex, 1);
      toList.cards.push(movedCard);

      return newLists;
    });
  };

  if (loading) {
    return <LoadingSpinner message="Loading board..." />;
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <div className="rounded-full bg-destructive/10 p-3">
          <svg className="h-8 w-8 text-destructive" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <div className="text-center space-y-2">
          <h3 className="text-lg font-semibold text-destructive">{error}</h3>
          <p className="text-muted-foreground">Unable to load the board. Please try again.</p>
        </div>
        <Link to="/dashboard">
          <Button variant="outline">
            <svg className="mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Dashboard
          </Button>
        </Link>
      </div>
    );
  }

  if (!board) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <div className="rounded-full bg-muted p-3">
          <svg className="h-8 w-8 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 12h6m-6-4h6m2 5.291A7.962 7.962 0 0112 15c-2.34 0-4.29-.836-5.878-2.121M12 2l3 3-3 3-3-3 3-3z" />
          </svg>
        </div>
        <div className="text-center space-y-2">
          <h3 className="text-lg font-semibold">Board not found</h3>
          <p className="text-muted-foreground">The board you're looking for doesn't exist or has been deleted.</p>
        </div>
        <Link to="/dashboard">
          <Button>
            <svg className="mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Dashboard
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20 flex flex-col">
      <BoardHeader
        board={board}
        onInviteClick={() => setShowInviteModal(true)}
      />

      <div className="flex-1 px-6 py-8">
        <div className="flex gap-6 overflow-x-auto pb-4 scrollbar-thin scrollbar-thumb-muted scrollbar-track-transparent h-full min-h-[600px]">
          {lists
            .sort((a, b) => a.order - b.order)
            .map((list) => (
              <List
                key={list._id}
                list={list}
                boardId={boardId}
                onListUpdated={handleListUpdated}
                onListDeleted={handleListDeleted}
                onCardCreated={handleCardCreated}
                onCardUpdated={handleCardUpdated}
                onCardDeleted={handleCardDeleted}
                onCardMoved={handleCardMoved}
              />
            ))}

          <CreateListForm
            boardId={boardId}
            onListCreated={handleListCreated}
          />
        </div>
      </div>

      {showInviteModal && (
        <InviteMemberModal
          board={board}
          onClose={() => setShowInviteModal(false)}
          onMemberInvited={fetchBoardData}
        />
      )}
    </div>
  );
};

export default Board;